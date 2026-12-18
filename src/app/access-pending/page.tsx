import Link from "next/link";
import { signOut } from "@/app/login/actions";

export default function AccessPendingPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-amber-50 text-xl">!</div>
        <h1 className="mt-5 text-2xl font-semibold">Institute access is not ready</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Your account is signed in, but there is no active institute membership available. Please contact your institute administrator.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium">Home</Link>
          <form action={signOut}><button className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white">Sign out</button></form>
        </div>
      </section>
    </main>
  );
}
