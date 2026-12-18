import { signOut } from "@/app/login/actions";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function InstituteHomePage() {
  const { membership } = await requireInstituteRole(["owner", "admin"]);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5 py-8">
      <header className="flex items-center justify-between border-b border-[var(--border)] pb-5">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">Institute workspace</p><h1 className="mt-2 text-2xl font-semibold">Institute administration</h1></div>
        <form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium">Sign out</button></form>
      </header>
      <section className="mt-8 rounded-3xl border border-[var(--border)] bg-white p-6">
        <p className="text-sm text-[var(--muted)]">Active institute</p>
        <h2 className="mt-2 text-xl font-semibold">{membership.institutes?.name ?? "Your institute"}</h2>
        <p className="mt-2 text-sm capitalize text-[var(--muted)]">Signed in as {membership.role}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/institute/invite" className="rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white">Invite a member</Link>
        </div>
        <p className="mt-6 text-sm leading-6 text-[var(--muted)]">Student management, teacher management, classes, reports and institute settings will be built in the next dashboard phase.</p>
      </section>
    </main>
  );
}
