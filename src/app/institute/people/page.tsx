import Link from "next/link";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateMemberStatus } from "./actions";

type Props = { searchParams: Promise<{ error?: string; updated?: string; q?: string; role?: string; status?: string }> };

export const dynamic = "force-dynamic";

export default async function PeoplePage({ searchParams }: Props) {
  const { supabase, userId, membership } = await requireInstituteRole(["owner", "admin"]);
  const instituteId = membership.institute_id;
  const [{ data: members, error }, { data: activity }, params] = await Promise.all([
    supabase.from("institute_members")
      .select("id,user_id,role,status,created_at")
      .eq("institute_id", instituteId)
      .order("created_at", { ascending: false }),
    supabase.from("audit_logs").select("id,action,target_type,created_at,metadata")
      .eq("institute_id", instituteId).order("created_at", { ascending: false }).limit(15),
    searchParams
  ]);
  if (error) redirect("/institute?error=people");
  const rows = members ?? [];
  const admin = createAdminClient();
  const ids = rows.map((row) => row.user_id);
  const { data: profiles } = ids.length
    ? await admin.from("profiles").select("user_id,display_name").in("user_id", ids)
    : { data: [] as { user_id: string; display_name: string | null }[] };
  const names = new Map((profiles ?? []).map((p) => [p.user_id, p.display_name]));
  const canManage = (role: string) => role !== "owner" && (membership.role === "owner" || (role === "teacher" || role === "student"));
  const query = (params.q ?? "").trim().slice(0, 100).toLocaleLowerCase();
  const roleFilter = ["owner", "admin", "teacher", "student"].includes(params.role ?? "") ? params.role : "";
  const statusFilter = ["active", "invited", "suspended", "removed"].includes(params.status ?? "") ? params.status : "";
  const filteredRows = rows.filter((row) => {
    const name = names.get(row.user_id)?.trim() || "Member account";
    return (!query || name.toLocaleLowerCase().includes(query)) &&
      (!roleFilter || row.role === roleFilter) &&
      (!statusFilter || row.status === statusFilter);
  });

  return (
    <main className="min-h-screen bg-[var(--background)] px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/institute" className="text-sm font-medium text-violet-700 hover:underline">← Dashboard</Link>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Institute workspace</p><h1 className="mt-2 text-3xl font-semibold">People & access</h1><p className="mt-2 text-sm text-[var(--muted)]">Manage memberships only inside your active institute.</p></div>
          <Link href="/institute/invite" className="rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white">Invite member</Link>
        </div>
        {params.updated ? <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Membership updated.</p> : null}
        {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Action blocked or could not be completed. Check role permissions and membership status.</p> : null}
        <section className="mt-7 overflow-hidden rounded-2xl border border-[var(--border)] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] p-5"><div><h2 className="font-semibold">Institute members</h2><p className="mt-1 text-xs text-[var(--muted)]">Showing {filteredRows.length} of {rows.length} institute members.</p></div><form method="get" className="grid w-full gap-2 sm:w-auto sm:grid-cols-[minmax(160px,1fr)_auto_auto_auto]"><label className="sr-only" htmlFor="member-search">Search members</label><input id="member-search" name="q" defaultValue={params.q ?? ""} placeholder="Search by display name" className="min-w-0 rounded-lg border border-[var(--border)] px-3 py-2 text-sm"/><label className="sr-only" htmlFor="member-role">Filter by role</label><select id="member-role" name="role" defaultValue={roleFilter} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"><option value="">All roles</option><option value="owner">Owner</option><option value="admin">Admin</option><option value="teacher">Teacher</option><option value="student">Student</option></select><label className="sr-only" htmlFor="member-status">Filter by status</label><select id="member-status" name="status" defaultValue={statusFilter} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"><option value="">All statuses</option><option value="active">Active</option><option value="invited">Invited</option><option value="suspended">Suspended</option><option value="removed">Removed</option></select><button className="rounded-lg bg-violet-700 px-3 py-2 text-sm font-semibold text-white">Filter</button></form></div>
          <div className="divide-y divide-[var(--border)]">
            {filteredRows.map((row) => <div key={row.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="min-w-0"><p className="truncate text-sm font-medium">{names.get(row.user_id)?.trim() || "Member account"}</p><p className="mt-1 text-xs capitalize text-[var(--muted)]">{row.role} · {row.status} · joined {new Date(row.created_at).toLocaleDateString("en-IN")}</p></div>
              {canManage(row.role) && row.user_id !== userId && row.status !== "removed" && row.status !== "invited" ? <form action={updateMemberStatus} className="flex flex-wrap items-center gap-2"><input type="hidden" name="member_id" value={row.id}/>{row.status === "active" ? <button name="status" value="suspended" className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-medium text-amber-800">Suspend</button> : <button name="status" value="active" className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-800">Reactivate</button>}<button name="status" value="removed" className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">Remove</button></form> : <span className="text-xs text-[var(--muted)]">Protected account</span>}
            </div>)}
            {filteredRows.length === 0 ? <p className="p-8 text-center text-sm text-[var(--muted)]">No members match these filters.</p> : null}
          </div>
        </section>
        <section id="activity" className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="font-semibold">Recent activity</h2><p className="mt-1 text-xs text-[var(--muted)]">Latest administrative events recorded for this institute.</p><div className="mt-4 divide-y divide-[var(--border)]">{(activity ?? []).map((event) => <div key={event.id} className="flex flex-wrap justify-between gap-2 py-3"><div><p className="text-sm font-medium">{event.action.replaceAll(".", " ")}</p><p className="mt-1 text-xs text-[var(--muted)]">{event.target_type ?? "Workspace"}{event.metadata && Object.keys(event.metadata).length ? " · Details recorded" : ""}</p></div><time className="text-xs text-[var(--muted)]">{new Date(event.created_at).toLocaleString("en-IN")}</time></div>)}{!activity?.length ? <p className="py-5 text-sm text-[var(--muted)]">No activity recorded yet.</p> : null}</div></section>
        <p className="mt-4 text-xs text-[var(--muted)]">Account emails and private authentication details are not displayed. Owners cannot remove themselves or another owner. Institute admins cannot manage other admins.</p>
      </div>
    </main>
  );
}
