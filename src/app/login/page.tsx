import Link from "next/link";
import { signIn } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white p-7 shadow-[0_24px_80px_-48px_rgba(36,43,76,0.35)] sm:p-9">
        <Link href="/" className="text-sm font-semibold text-violet-700">← AI Study Mate</Link>
        <p className="mt-9 text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">Institute access</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Sign in with the email address and password provided for your institute account.</p>

        {params.error ? (
          <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            We could not sign you in. Check your details or contact your institute administrator.
          </p>
        ) : null}

        <form action={signIn} className="mt-7 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Email address</span>
            <input name="email" type="email" autoComplete="email" required maxLength={254} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100" placeholder="you@institute.com" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Password</span>
            <input name="password" type="password" autoComplete="current-password" required maxLength={1024} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100" placeholder="Enter your password" />
          </label>
          <button type="submit" className="w-full rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-semibold text-white transition hover:opacity-90">Sign in</button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/forgot-password" className="text-sm font-medium text-violet-700 hover:underline">Forgot password?</Link>
        </div>
        <p className="mt-7 border-t border-[var(--border)] pt-5 text-center text-xs leading-5 text-[var(--muted)]">
          Accounts are issued by participating institutes. Public account registration is not available.
        </p>
      </section>
    </main>
  );
}
