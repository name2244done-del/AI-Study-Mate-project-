"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || email.length > 254) redirect("/forgot-password?sent=1");

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;

  if (!origin) redirect("/forgot-password?error=config");

  const siteUrl = origin.startsWith("http") ? origin : `https://${origin}`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    // Keep the response generic; never reveal whether an account exists.
    redirect("/forgot-password?error=delivery");
  }

  redirect("/forgot-password?sent=1");
}
