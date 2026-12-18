import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requirePlatformAdmin() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect("/login");

  const { data: allowed, error } = await supabase.rpc("is_platform_admin");
  if (error || allowed !== true) redirect("/dashboard");
  return { supabase, userId: claims.claims.sub };
}
