import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "./env";

export function createClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createBrowserClient(url, publishableKey);
}

/**
 * Auth callback pages exchange the one-time PKCE code explicitly.
 * Disable automatic URL detection here so Supabase does not consume the
 * code during client initialization before the callback effect can exchange it.
 */
export function createAuthCallbackClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createBrowserClient(url, publishableKey, {
    auth: { detectSessionInUrl: false }
  });
}
