import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getSafeAuthNext } from "@/lib/auth/redirects";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const rawType = requestUrl.searchParams.get("type");
  const next = getSafeAuthNext(requestUrl.searchParams.get("next"));
  const supabase = await createClient();

  if (tokenHash && (rawType === "invite" || rawType === "recovery")) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: rawType as EmailOtpType
    });
    if (error) return NextResponse.redirect(new URL("/login?error=invalid", request.url));
    return NextResponse.redirect(new URL(next, request.url));
  }

  if (!code) return NextResponse.redirect(new URL("/login?error=invalid", request.url));

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login?error=invalid", request.url));

  return NextResponse.redirect(new URL(next, request.url));
}
