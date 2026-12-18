"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canInviteRole } from "@/lib/auth/permissions";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function inviteInstituteMember(formData: FormData) {
  const instituteId = String(formData.get("institute_id") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("display_name") ?? "").trim();
  const role = String(formData.get("role") ?? "");

  if (!/^[0-9a-f-]{36}$/i.test(instituteId) || !EMAIL_PATTERN.test(email) || email.length > 254 ||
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

  if (!membership || !["owner", "admin"].includes(membership.role)) {
    redirect("/access-pending");
  }

  if (!canInviteRole(membership.role, role)) {
    redirect("/institute/invite?error=permission");
  }

  const { data: institute } = await supabase
    .from("institutes")
    .select("status")
    .eq("id", instituteId)
    .maybeSingle();

  if (institute?.status !== "active") redirect("/access-pending");

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!origin) redirect("/institute/invite?error=configuration");
  const siteUrl = origin.startsWith("http") ? origin : `https://${origin}`;

  const admin = createAdminClient();
  const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${siteUrl}/auth/callback?next=/auth/accept-invite`,
    data: { display_name: displayName || null }
  });

  if (inviteError || !invitation.user) {
    redirect("/institute/invite?error=invite");
  }

  const { error: profileError } = await admin
    .from("profiles")
    .upsert({ user_id: invitation.user.id, display_name: displayName || null }, { onConflict: "user_id" });

  if (profileError) {
    await admin.auth.admin.deleteUser(invitation.user.id);
    redirect("/institute/invite?error=invite");
  }

  const { error: membershipError } = await admin
    .from("institute_members")
    .insert({
      institute_id: instituteId,
      user_id: invitation.user.id,
      role,
      status: "invited"
    });

  if (membershipError) {
    await admin.auth.admin.deleteUser(invitation.user.id);
    redirect("/institute/invite?error=invite");
  }

  redirect("/institute/invite?sent=1");
}
