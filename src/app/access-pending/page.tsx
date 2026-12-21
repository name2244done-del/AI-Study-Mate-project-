import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { acceptExistingMembership } from "./actions";
import { signOut } from "@/app/login/actions";

type Props = { searchParams: Promise<{ error?: string }> };
export const dynamic = "force-dynamic";

export default async function AccessPendingPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const admin = createAdminClient();
  const { data: pending } = await admin
    .from("institute_members")
    .select("institute_id,role,institutes!institute_members_institute_id_fkey!inner(name,status)")
    .eq("user_id", userId)
    .eq("status", "invited")
    .eq("institutes.status", "active");

  const invitations = (pending ?? []) as unknown as Array<{
    institute_id: string;
    role: string;
    institutes: { name: string; status: string } | null;
  }>;
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-white p-8 shadow-sm">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-amber-50 text-xl">!</div>
        <h1 className="mt-5 text-2xl font-semibold">Institute access is not ready</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Your account is signed in. If an institute has invited you, accept that invitation below.</p>
        {params.error ? <p role="alert" className="mt-4 text-sm text-rose-700">That invitation could not be accepted. Refresh and try again.</p> : null}
        {invitations.length > 0 ? <div className="mt-6 space-y-3">{invitations.map((item) => <form key={item.institute_id} action={acceptExistingMembership} className="rounded-2xl border border-[var(--border)] p-4"><input type="hidden" name="institute_id" value={item.institute_id} /><p className="font-semibold">{item.institutes?.name ?? "Institute"}</p><p className="mt-1 text-sm capitalize text-[var(--muted)]">Invited as {item.role}</p><button className="mt-3 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white">Accept invitation</button></form>)}</div> : <p className="mt-6 text-sm text-[var(--muted)]">No pending institute invitations were found. Please contact your institute administrator.</p>}
        <div className="mt-7 flex flex-wrap gap-3"><Link href="/" className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium">Home</Link><form action={signOut}><button className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white">Sign out</button></form></div>
      </section>
    </main>
  );
}
