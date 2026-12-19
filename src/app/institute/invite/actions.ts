"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canInviteRole } from "@/lib/auth/permissions";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN = /^[0-9a-f-]{36}$/i;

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

export async function inviteInstituteMember(formData: FormData) {
  const instituteId = String(formData.get("institute_id") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("display_name") ?? "").trim();
  const role = String(formData.get("role") ?? "");

  if (!UUID_PATTERN.test(instituteId) || !EMAIL_PATTERN.test(email) || email.length > 254 ||
      displayName.length > 120 || !canInviteRole("owner", role)) {
    redirect("/institute/invite?error=invalid");
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: membership } = await supabase
    .from("institute_members")
    .select("role")
    .eq("institute_id", instituteId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (!membership || !["owner", "admin"].includes(membership.role)) redirect("/access-pending");
  if (!canInviteRole(membership.role, role)) redirect("/institute/invite?error=permission");

  const { data: institute } = await supabase.from("institutes")
    .select("status").eq("id", instituteId).maybeSingle();
  if (institute?.status !== "active") redirect("/access-pending");

  const admin = createAdminClient();
  const { data: withinQuota, error: quotaError } = await admin.rpc("consume_invitation_quota", {
    _institute_id: instituteId,
    _actor_user_id: userId,
    _max_attempts: 20,
    _window_seconds: 3600
  });
  if (quotaError || withinQuota !== true) redirect("/institute/invite?error=rate");

  // Use the active deployment URL for both new-user invitations and existing-user magic links.
  const deploymentOrigin = process.env.VERCEL_URL;
  const origin = process.env.VERCEL_ENV === "preview" && deploymentOrigin
    ? deploymentOrigin
    : process.env.NEXT_PUBLIC_SITE_URL ?? deploymentOrigin ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!origin) redirect("/institute/invite?error=configuration");
  const siteUrl = origin.startsWith("http") ? origin : `https://${origin}`;

  let existingUser;
  try {
    existingUser = await findExistingUser(admin, email);
  } catch {
    redirect("/institute/invite?error=invite");
  }

  if (existingUser) {
    const { data: previous, error: previousError } = await admin.from("institute_members")
      .select("id,status,role").eq("institute_id", instituteId).eq("user_id", existingUser.id).maybeSingle();
    if (previousError || previous?.status === "active" || previous?.status === "invited") {
      redirect("/institute/invite?error=duplicate");
    }
    let invitedMembershipId = previous?.id ?? null;
    if (previous) {
      const { error } = await admin.from("institute_members").update({ role, status: "invited" }).eq("id", previous.id);
      if (error) redirect("/institute/invite?error=invite");
    } else {
      const { data: created, error } = await admin.from("institute_members").insert({
        institute_id: instituteId, user_id: existingUser.id, role, status: "invited"
      }).select("id").single();
      if (error || !created) redirect("/institute/invite?error=invite");
      invitedMembershipId = created.id;
    }
    const { error: auditError } = await admin.from("audit_logs").insert({
      institute_id: instituteId,
      actor_user_id: userId,
      action: "member.invitation_created",
      target_type: "institute_member",
      target_id: invitedMembershipId,
      metadata: { role }
    });
    if (auditError) {
      if (previous) {
        await admin.from("institute_members").update({ role: previous.role, status: previous.status }).eq("id", previous.id);
      } else if (invitedMembershipId) {
        await admin.from("institute_members").update({ status: "removed" }).eq("id", invitedMembershipId);
      }
      redirect("/institute/invite?error=invite");
    }

    const { error: emailError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${siteUrl}/auth/callback?next=/auth/accept-invite`
      }
    });
    if (emailError) {
      if (previous) {
        await admin.from("institute_members").update({ role: previous.role, status: previous.status }).eq("id", previous.id);
      } else if (invitedMembershipId) {
        await admin.from("institute_members").update({ status: "removed" }).eq("id", invitedMembershipId);
      }
      redirect("/institute/invite?error=invite");
    }
    redirect("/institute/invite?sent=1");
  }

  const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${siteUrl}/auth/callback?next=/auth/accept-invite`,
    data: { display_name: displayName || null }
  });
  if (inviteError || !invitation.user) redirect("/institute/invite?error=invite");

  const { error: profileError } = await admin.from("profiles").upsert(
    { user_id: invitation.user.id, display_name: displayName || null }, { onConflict: "user_id" }
  );
  if (profileError) {
    await admin.auth.admin.deleteUser(invitation.user.id);
    redirect("/institute/invite?error=invite");
  }

  const { data: createdMembership, error: membershipError } = await admin.from("institute_members").insert({
    institute_id: instituteId, user_id: invitation.user.id, role, status: "invited"
  }).select("id").single();
  if (membershipError || !createdMembership) {
    await admin.auth.admin.deleteUser(invitation.user.id);
    redirect("/institute/invite?error=invite");
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    institute_id: instituteId,
    actor_user_id: userId,
    action: "member.invitation_created",
    target_type: "institute_member",
    target_id: createdMembership.id,
    metadata: { role }
  });
  if (auditError) {
    await admin.auth.admin.deleteUser(invitation.user.id);
    redirect("/institute/invite?error=invite");
  }
  redirect("/institute/invite?sent=1");
}
