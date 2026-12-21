import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function requirePlatformAdmin() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect("/login");

  const admin = createAdminClient();
  const { data: allowed, error } = await admin.rpc("is_platform_admin_for_user", { _user_id: claims.claims.sub });
  if (error || allowed !== true) redirect("/dashboard");
  return { supabase, userId: claims.claims.sub };
}
