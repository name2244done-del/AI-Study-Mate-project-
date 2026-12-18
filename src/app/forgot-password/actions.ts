"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || email.length > 254) redirect("/forgot-password?sent=1");

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (origin) {
    const siteUrl = origin.startsWith("http") ? origin : `https://${origin}`;
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?next=/reset-password`
    });
  }

  // Always show the same confirmation to avoid exposing whether an account exists.
  redirect("/forgot-password?sent=1");
}
