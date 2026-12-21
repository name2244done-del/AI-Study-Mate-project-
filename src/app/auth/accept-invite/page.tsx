import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { acceptInvitation } from "./actions";

type Props = { searchParams: Promise<{ error?: string }> };
export const dynamic = "force-dynamic";

export default async function AcceptInvitationPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login?error=invalid");

  const admin = createAdminClient();
  const { data: pending } = await admin
    .from("institute_members")
    .select("institute_id,institutes!institute_members_institute_id_fkey!inner(name,status)")
    .eq("user_id", userId)
    .eq("status", "invited")
    .eq("institutes.status", "active");

  const invitations = (pending ?? []) as unknown as Array<{
    institute_id: string;
    institutes: { name: string; status: string } | null;
  }>;
  if (invitations.length === 0) redirect("/access-pending");
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white p-7 shadow-sm sm:p-9">
        <Link href="/" className="text-sm font-semibold text-violet-700">← AI Study Mate</Link>
        <h1 className="mt-9 text-3xl font-semibold tracking-tight">Set up your account</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Choose the institute invitation to accept and create your password.</p>
        {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">Please use a matching password with at least 12 characters.</p> : null}
        <form action={acceptInvitation} className="mt-7 space-y-4">
          <label className="block"><span className="mb-2 block text-sm font-medium">Institute invitation</span><select name="institute_id" required className="w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-sm">{invitations.map((item) => <option key={item.institute_id} value={item.institute_id}>{item.institutes?.name ?? "Institute"}</option>)}</select></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">Create password</span><input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">Confirm password</span><input name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm" /></label>
          <button className="w-full rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-semibold text-white">Accept invitation</button>
        </form>
      </section>
    </main>
  );
}
