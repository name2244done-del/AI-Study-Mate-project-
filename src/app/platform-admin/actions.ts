"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function findExistingUser(admin: ReturnType<typeof createAdminClient>, email: string) {
  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const found = data.users.find((user) => user.email?.toLowerCase() === email);
    if (found) return found;
    if (data.users.length < 1000) return null;
  }
  throw new Error("User lookup limit reached");
}

export async function createInstituteWithOwner(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const email = String(formData.get("owner_email") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("owner_name") ?? "").trim();

  if (name.length < 2 || name.length > 160 || !SLUG_PATTERN.test(slug) || slug.length > 80 ||
      !EMAIL_PATTERN.test(email) || email.length > 254 || displayName.length > 120) {
    redirect("/platform-admin?error=invalid");
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const actorId = claims?.claims?.sub;
  if (!actorId) redirect("/login");
  const admin = createAdminClient();
  const { data: allowed, error: accessError } = await admin.rpc("is_platform_admin_for_user", { _user_id: actorId });
  if (accessError || allowed !== true) redirect("/dashboard");

  // Use the current Vercel deployment host for Preview emails. A production URL
  // here sends preview invitations/recovery links to the unrelated production landing page.
  const deploymentOrigin = process.env.VERCEL_URL;
  const origin = process.env.VERCEL_ENV === "preview" && deploymentOrigin
    ? deploymentOrigin
    : process.env.NEXT_PUBLIC_SITE_URL ?? deploymentOrigin ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!origin) redirect("/platform-admin?error=configuration");
  const siteUrl = origin.startsWith("http") ? origin : `https://${origin}`;
  const { data: duplicate } = await admin.from("institutes").select("id").eq("slug", slug).maybeSingle();
  if (duplicate) redirect("/platform-admin?error=duplicate");

  let existingUser;
  try {
    existingUser = await findExistingUser(admin, email);
  } catch {
    redirect("/platform-admin?error=provision");
  }

  let newAuthUserId: string | null = null;
  if (!existingUser) {
    const { data: invitation, error } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?next=/auth/accept-invite`,
      data: { display_name: displayName || null }
    });
    if (error || !invitation.user) redirect("/platform-admin?error=provision");
    newAuthUserId = invitation.user.id;
    existingUser = invitation.user;
  }

  const { data: institute, error: instituteError } = await admin.from("institutes")
    .insert({ name, slug, status: "active" })
    .select("id")
    .single();

  if (instituteError || !institute) {
    if (newAuthUserId) await admin.auth.admin.deleteUser(newAuthUserId);
    redirect("/platform-admin?error=provision");
  }

  const { data: withinQuota, error: quotaError } = await admin.rpc("consume_invitation_quota", {
    _institute_id: institute.id,
    _actor_user_id: actorId,
    _max_attempts: 20,
    _window_seconds: 3600
  });
  if (quotaError || withinQuota !== true) {
    await admin.from("institutes").update({ status: "archived" }).eq("id", institute.id);
    if (newAuthUserId) await admin.auth.admin.deleteUser(newAuthUserId);
    redirect("/platform-admin?error=provision");
  }

  if (newAuthUserId) {
    const { error: profileError } = await admin.from("profiles").upsert(
      { user_id: newAuthUserId, display_name: displayName || null },
      { onConflict: "user_id" }
    );
    if (profileError) {
      await admin.from("institutes").update({ status: "archived" }).eq("id", institute.id);
      await admin.auth.admin.deleteUser(newAuthUserId);
      redirect("/platform-admin?error=provision");
    }
  }

  const { data: membership, error: membershipError } = await admin.from("institute_members").insert({
    institute_id: institute.id,
    user_id: existingUser.id,
    role: "owner",
    status: "invited"
  }).select("id").single();

  if (membershipError || !membership) {
    await admin.from("institutes").update({ status: "archived" }).eq("id", institute.id);
    if (newAuthUserId) await admin.auth.admin.deleteUser(newAuthUserId);
    redirect("/platform-admin?error=provision");
  }

  const { error: auditError } = await admin.from("audit_logs").insert([
    {
      institute_id: institute.id,
      actor_user_id: actorId,
      action: "institute.created",
      target_type: "institute",
      target_id: institute.id,
      metadata: { slug }
    },
    {
      institute_id: institute.id,
      actor_user_id: actorId,
      action: "member.owner_invited",
      target_type: "institute_member",
      target_id: membership.id,
      metadata: { role: "owner" }
    }
  ]);

  if (auditError) {
    await admin.from("institute_members").update({ status: "removed" }).eq("id", membership.id);
    await admin.from("institutes").update({ status: "archived" }).eq("id", institute.id);
    if (newAuthUserId) await admin.auth.admin.deleteUser(newAuthUserId);
    redirect("/platform-admin?error=provision");
  }

  if (!newAuthUserId) {
    const { error: emailError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${siteUrl}/auth/callback?next=/auth/accept-invite`
      }
    });
    if (emailError) {
      await admin.from("institute_members").update({ status: "removed" }).eq("id", membership.id);
      await admin.from("institutes").update({ status: "archived" }).eq("id", institute.id);
      redirect("/platform-admin?error=provision");
    }
  }

  redirect("/platform-admin?created=1");
}
