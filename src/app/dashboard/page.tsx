import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";
import { getRoleHome } from "@/lib/auth/redirects";

type Membership = {
  id: string;
  institute_id: string;
  role: string;
  status: string;
  institutes: { name: string; slug: string; status: string } | null;
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data, error } = await supabase
    .from("institute_members")
    .select("id,institute_id,role,status,institutes!inner(name,slug,status)")
    .eq("user_id", userId)
    .eq("status", "active")
    .eq("institutes.status", "active");

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5 py-12">
        <h1 className="text-2xl font-semibold">Account setup is pending</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Your sign-in worked, but the institute access service is not available yet. Please contact the platform administrator.</p>
        <form action={signOut} className="mt-6"><button className="rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white">Sign out</button></form>
      </main>
    );
  }

  const memberships = (data ?? []) as unknown as Membership[];
  if (memberships.length === 0) redirect("/access-pending");
  if (memberships.length === 1) redirect(getRoleHome(memberships[0].role));

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-5 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">Your learning account</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Choose an institute</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">You have access to more than one institute. Choose where you want to continue.</p>
      <div className="mt-8 grid gap-3">
        {memberships.map((membership) => (
          <form key={membership.id} action={async () => {
            "use server";
            const current = await createClient();
            const { data: verified } = await current.auth.getClaims();
            if (!verified?.claims?.sub) redirect("/login");
            const { data: check } = await current
              .from("institute_members")
              .select("role")
              .eq("id", membership.id)
              .eq("user_id", verified.claims.sub)
              .eq("status", "active")
              .maybeSingle();
            if (!check) redirect("/access-pending");
            redirect(getRoleHome(check.role));
          }} className="rounded-2xl border border-[var(--border)] bg-white p-5 text-left shadow-sm">
            <p className="font-semibold">{membership.institutes?.name ?? "Institute"}</p>
            <p className="mt-1 text-sm capitalize text-[var(--muted)]">{membership.role}</p>
            <button className="mt-4 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white">Continue</button>
          </form>
        ))}
      </div>
      <form action={signOut} className="mt-8"><button className="text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)]">Sign out</button></form>
    </main>
  );
}
