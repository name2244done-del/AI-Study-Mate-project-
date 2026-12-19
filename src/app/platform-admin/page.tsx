import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePlatformAdmin } from "@/lib/auth/require-platform-admin";
import { signOut } from "@/app/login/actions";
import { createInstituteWithOwner } from "./actions";

type Props = { searchParams: Promise<{ created?: string; error?: string }> };

export const dynamic = "force-dynamic";

export default async function PlatformAdminPage({ searchParams }: Props) {
  await requirePlatformAdmin();
  const admin = createAdminClient();

  const [{ data: institutes, error }, { count: memberCount }, { count: userCount }] = await Promise.all([
    admin.from("institutes").select("id,name,slug,status,created_at").order("created_at", { ascending: false }).limit(100),
    admin.from("institute_members").select("id", { count: "exact", head: true }),
    admin.from("profiles").select("user_id", { count: "exact", head: true })
  ]);

  if (error) redirect("/access-pending");
  const rows = institutes ?? [];
  const params = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">Platform operations</p><h1 className="mt-2 text-3xl font-semibold">Super Admin</h1><p className="mt-2 text-sm text-[var(--muted)]">Platform-wide overview. Access is checked against the private platform-admin registry.</p></div>
        <form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium">Sign out</button></form>
      </header>
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-sm text-[var(--muted)]">Institutes</p><p className="mt-2 text-3xl font-semibold">{rows.length}</p></article>
        <article className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-sm text-[var(--muted)]">Institute memberships</p><p className="mt-2 text-3xl font-semibold">{memberCount ?? 0}</p></article>
        <article className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-sm text-[var(--muted)]">Profiles</p><p className="mt-2 text-3xl font-semibold">{userCount ?? 0}</p></article>
      </section>
      <section className="mt-8 rounded-3xl border border-[var(--border)] bg-white p-6">
        <h2 className="text-xl font-semibold">Create institute and invite owner</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Only a platform administrator can create an institute and issue its first owner invitation.</p>
        {params.created ? <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Institute created and owner invitation prepared. Existing users can sign in and accept the pending membership.</p> : null}
        {params.error === "duplicate" ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">This institute slug already exists. Open the existing institute instead of creating it again.</p> : params.error === "invalid" ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">Please check the institute name, slug format, and owner email.</p> : params.error ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">Institute setup could not be completed. Check the Supabase Auth invitation configuration and server logs before retrying.</p> : null}
        <form action={createInstituteWithOwner} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="mb-2 block text-sm font-medium">Institute name</span><input name="name" required minLength={2} maxLength={160} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">Institute slug</span><input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} placeholder="sample-institute" className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">First owner name (optional)</span><input name="owner_name" maxLength={120} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm" /></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">First owner email</span><input name="owner_email" type="email" required maxLength={254} className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-sm" /></label>
          <div className="sm:col-span-2"><button className="rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white">Create institute and invite owner</button></div>
        </form>
      </section>
      <section className="mt-8 rounded-3xl border border-[var(--border)] bg-white p-6">
        <h2 className="text-xl font-semibold">Institutes</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Showing up to 100 most recently created institutes.</p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead><tr className="border-b border-[var(--border)] text-[var(--muted)]"><th className="py-3 pr-4 font-medium">Name</th><th className="py-3 pr-4 font-medium">Slug</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 font-medium">Created</th></tr></thead>
            <tbody>{rows.map((item) => <tr key={item.id} className="border-b border-[var(--border)] last:border-0"><td className="py-3 pr-4 font-medium">{item.name}</td><td className="py-3 pr-4">{item.slug}</td><td className="py-3 pr-4 capitalize">{item.status}</td><td className="py-3">{new Date(item.created_at).toLocaleDateString("en-IN")}</td></tr>)}</tbody>
          </table>
          {rows.length === 0 ? <p className="py-6 text-sm text-[var(--muted)]">No institutes have been created yet.</p> : null}
        </div>
      </section>
    </main>
  );
}
