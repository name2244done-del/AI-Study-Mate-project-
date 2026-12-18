import Link from "next/link";
import { updatePassword } from "./actions";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function ResetPasswordPage({ searchParams }: Props) {
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white p-7 shadow-sm sm:p-9">
        <Link href="/login" className="text-sm font-semibold text-violet-700">← AI Study Mate</Link>
        <h1 className="mt-9 text-3xl font-semibold tracking-tight">Choose a new password</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Use at least 12 characters. Do not reuse a password from another account.</p>
        {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">The password could not be updated. Check the requirements and try again.</p> : null}
        <form action={updatePassword} className="mt-7 space-y-4">
          <label className="block"><span className="mb-2 block text-sm font-medium">New password</span><input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm outline-none focus:border-violet-500" /></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">Confirm password</span><input name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm outline-none focus:border-violet-500" /></label>
          <button className="w-full rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-semibold text-white">Update password</button>
        </form>
      </section>
    </main>
  );
}
