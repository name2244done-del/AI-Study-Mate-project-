"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_PATTERN = /^[0-9a-f-]{36}$/i;

export async function acceptInvitation(formData: FormData) {
  const instituteId = String(formData.get("institute_id") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (!UUID_PATTERN.test(instituteId) || password.length < 12 || password.length > 128 || password !== confirmation) {
    redirect("/auth/accept-invite?error=invalid");
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login?error=invalid");

  const admin = createAdminClient();
  const { data: pending, error: lookupError } = await admin
    .from("institute_members")
    .select("id")
    .eq("institute_id", instituteId)
    .eq("user_id", userId)
    .eq("status", "invited")
    .maybeSingle();

  if (lookupError || !pending) redirect("/access-pending");

  const { error: passwordError } = await supabase.auth.updateUser({ password });
  if (passwordError) redirect("/auth/accept-invite?error=invalid");

  const { data: activated, error } = await admin
    .from("institute_members")
    .update({ status: "active" })
    .eq("id", pending.id)
    .eq("institute_id", instituteId)
    .eq("user_id", userId)
    .eq("status", "invited")
    .select("id")
    .maybeSingle();

  if (error || !activated) redirect("/access-pending");
  redirect("/dashboard");
}
