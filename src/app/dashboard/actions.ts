"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRoleHome } from "@/lib/auth/redirects";

export async function selectInstitute(formData: FormData) {
  const instituteId = String(formData.get("institute_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(instituteId)) redirect("/dashboard");

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: membership } = await supabase
    .from("institute_members")
    .select("role,institutes!institute_members_institute_id_fkey!inner(status)")
    .eq("institute_id", instituteId)
    .eq("user_id", userId)
    .eq("status", "active")
    .eq("institutes.status", "active")
    .maybeSingle();

  if (!membership) redirect("/access-pending");

  const cookieStore = await cookies();
  cookieStore.set("active-institute", instituteId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30
  });

  redirect(getRoleHome(membership.role));
}
