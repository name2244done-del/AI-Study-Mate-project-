"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function acceptInvitation(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (password.length < 12 || password.length > 128 || password !== confirmation) redirect("/auth/accept-invite?error=invalid");

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login?error=invalid");

  const { error: passwordError } = await supabase.auth.updateUser({ password });
  if (passwordError) redirect("/auth/accept-invite?error=invalid");

  try {
    const admin = createAdminClient();
    const { data: pending, error: lookupError } = await admin
      .from("institute_members")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "invited");

    if (lookupError || !pending?.length) redirect("/access-pending");

    const { error } = await admin
      .from("institute_members")
      .update({ status: "active" })
      .eq("user_id", userId)
      .eq("status", "invited");

    if (error) redirect("/access-pending");
  } catch {
    redirect("/access-pending");
  }

  redirect("/dashboard");
}
