import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { inviteInstituteMember } from "./actions";

type Props = { searchParams: Promise<{ error?: string; sent?: string }> };
export const dynamic = "force-dynamic";

export default async function InviteMemberPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: memberships } = await supabase
    .from("institute_members")
    .select("institute_id,role,institutes!inner(name,status)")
    .eq("user_id", userId)
    .eq("status", "active")
    .in("role", ["owner", "admin"])
    .eq("institutes.status", "active");

  const available = (memberships ?? []) as unknown as Array<{
    institute_id: string;
    role: string;
    institutes: { name: string; status: string } | null;
  }>;
  if (available.length === 0) redirect("/access-pending");
  const params = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-center px-5 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">Institute administration</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Invite a member</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Invite a new user by email, or add an existing AI Study Mate account to another institute. Existing users can sign in and accept their pending invitation.</p>
      {params.sent === "new" ? <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Invitation email sent. The member must set a password to activate access.</p> : null}
      {params.sent === "existing" ? <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Pending institute access created. The existing user can sign in and accept it from the access-pending page.</p> : null}
      {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{params.error === "duplicate" ? "This user already has an active or pending membership in the selected institute." : "The invitation could not be completed. Check your permissions and configuration."}</p> : null}
      <form action={inviteInstituteMember} className="mt-8 space-y-5 rounded-3xl border border-[var(--border)] bg-white p-6 shadow-sm">
        <label className="block"><span className="mb-2 block text-sm font-medium">Institute</span><select name="institute_id" required className="w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-sm">{available.map((item) => <option key={item.institute_id} value={item.institute_id}>{item.institutes?.name ?? "Institute"}</option>)}</select></label>
        <label className="block"><span className="mb-2 block text-sm font-medium">Full name (optional)</span><input name="display_name" maxLength={120} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm" /></label>
        <label className="block"><span className="mb-2 block text-sm font-medium">Email address</span><input name="email" type="email" required maxLength={254} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm" /></label>
        <label className="block"><span className="mb-2 block text-sm font-medium">Role</span><select name="role" required className="w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-sm"><option value="student">Student</option><option value="teacher">Teacher</option>{available.some((item) => item.role === "owner") ? <option value="admin">Institute admin</option> : null}</select></label>
        <button className="w-full rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-semibold text-white">Send invitation</button>
      </form>
    </main>
  );
}
