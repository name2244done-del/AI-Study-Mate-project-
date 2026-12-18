"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getSafeAuthNext } from "@/lib/auth/redirects";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Verifying your secure sign-in link…");

  useEffect(() => {
    let active = true;

    async function completeAuth() {
      const url = new URL(window.location.href);
      const next = getSafeAuthNext(url.searchParams.get("next"));
      const supabase = createClient();
      const code = url.searchParams.get("code");
      const tokenHash = url.searchParams.get("token_hash");
      const type = url.searchParams.get("type");
      const fragment = new URLSearchParams(url.hash.replace(/^#/, ""));
      const accessToken = fragment.get("access_token");
      const refreshToken = fragment.get("refresh_token");

      let error: Error | null = null;

      if (code) {
        const result = await supabase.auth.exchangeCodeForSession(code);
        error = result.error;
      } else if (tokenHash && (type === "invite" || type === "recovery")) {
        const result = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type
        });
        error = result.error;
      } else if (accessToken && refreshToken) {
        const result = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken
        });
        error = result.error;
      } else {
        error = new Error("The authentication link is incomplete or expired.");
      }

      if (!active) return;

      if (error) {
        router.replace("/login?error=invalid");
        return;
      }

      router.replace(next);
    }

    void completeAuth().catch(() => {
      if (active) router.replace("/login?error=invalid");
    });

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white p-7 text-center shadow-sm sm:p-9">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-violet-200 border-t-violet-700" aria-hidden="true" />
        <h1 className="mt-6 text-xl font-semibold">Securing your account</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]" role="status">{message}</p>
      </section>
    </main>
  );
}
