import Link from "next/link";
import { requestPasswordReset } from "./actions";

type Props = { searchParams: Promise<{ sent?: string; error?: string }> };

export default async function ForgotPasswordPage({ searchParams }: Props) {
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white p-7 shadow-sm sm:p-9">
        <Link href="/login" className="text-sm font-semibold text-violet-700">← Back to sign in</Link>
        <h1 className="mt-9 text-3xl font-semibold tracking-tight">Reset your password</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Enter your institute account email. If it is eligible, you will receive a secure recovery link.</p>
        {params.sent ? <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">If an account matches that address, a recovery email will be sent. Check your inbox and spam folder.</p> : null}
        {params.error === "delivery" ? <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800">The recovery email could not be sent. On the free Supabase email service, delivery is limited to organization team-member email addresses. Please verify the address or contact your institute administrator.</p> : null}
        {params.error === "config" ? <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">Password recovery is not configured for this deployment yet. Please contact your administrator.</p> : null}
        <form action={requestPasswordReset} className="mt-7 space-y-4">
          <label className="block"><span className="mb-2 block text-sm font-medium">Email address</span><input name="email" type="email" autoComplete="email" required maxLength={254} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm outline-none focus:border-violet-500" /></label>
          <button className="w-full rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-semibold text-white">Send recovery link</button>
        </form>
      </section>
    </main>
  );
}
