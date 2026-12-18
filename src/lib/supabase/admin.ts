import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdminSecret, getSupabasePublicEnv } from "./env";

export function createAdminClient() {
  const { url } = getSupabasePublicEnv();

  return createClient(url, getSupabaseAdminSecret(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  });
}
