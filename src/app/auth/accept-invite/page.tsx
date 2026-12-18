import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acceptInvitation } from "./actions";

type Props = { searchParams: Promise<{ error?: string }> };

export const dynamic = "force-dynamic";

export default async function AcceptInvitationPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect("/login?error=invalid");

  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white p-7 shadow-sm sm:p-9">
        <Link href="/" className="text-sm font-semibold text-violet-700">← AI Study Mate</Link>
        <h1 className="mt-9 text-3xl font-semibold tracking-tight">Set up your account</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Create a password to accept your institute invitation and activate your account.</p>
        {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">Please use a matching password with at least 12 characters.</p> : null}
        <form action={acceptInvitation} className="mt-7 space-y-4">
          <label className="block"><span className="mb-2 block text-sm font-medium">Create password</span><input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm outline-none focus:border-violet-500" /></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">Confirm password</span><input name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm outline-none focus:border-violet-500" /></label>
          <button className="w-full rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-semibold text-white">Accept invitation</button>
        </form>
      </section>
    </main>
  );
}
