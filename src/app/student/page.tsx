import { signOut } from "@/app/login/actions";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

export const dynamic = "force-dynamic";

export default async function StudentHomePage() {
  const { membership } = await requireInstituteRole(["student"]);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5 py-8">
      <header className="flex items-center justify-between border-b border-[var(--border)] pb-5">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">Student space</p><h1 className="mt-2 text-2xl font-semibold">Welcome to AI Study Mate</h1></div>
        <form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium">Sign out</button></form>
      </header>
      <section className="mt-8 rounded-3xl border border-[var(--border)] bg-white p-6">
        <p className="text-sm text-[var(--muted)]">Your active institute</p>
        <h2 className="mt-2 text-xl font-semibold">{membership.institutes?.name ?? "Your institute"}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Your student learning dashboard will be added in the upcoming student experience phase.</p>
      </section>
    </main>
  );
}
