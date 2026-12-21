"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_PATTERN = /^[0-9a-f-]{36}$/i;

export async function acceptExistingMembership(formData: FormData) {
  const instituteId = String(formData.get("institute_id") ?? "");
  if (!UUID_PATTERN.test(instituteId)) redirect("/access-pending?error=invalid");

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const admin = createAdminClient();
  const { data: pending, error: lookupError } = await admin
    .from("institute_members")
    .select("id")
    .eq("institute_id", instituteId)
    .eq("user_id", userId)
    .eq("status", "invited")
    .maybeSingle();

  if (lookupError || !pending) redirect("/access-pending?error=invalid");

  const { data: activated, error } = await admin
    .from("institute_members")
    .update({ status: "active" })
    .eq("id", pending.id)
    .eq("institute_id", instituteId)
    .eq("user_id", userId)
    .eq("status", "invited")
    .select("id")
    .maybeSingle();

  if (error || !activated) redirect("/access-pending?error=invalid");
  redirect("/dashboard");
}
