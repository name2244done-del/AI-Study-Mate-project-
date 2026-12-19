import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

export const dynamic = "force-dynamic";

type Metric = {
  label: string;
  value: number | null;
  detail: string;
  symbol: string;
};

function MetricCard({ metric }: { metric: Metric }) {
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm shadow-slate-900/[0.02]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[var(--muted)]">{metric.label}</p>
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-violet-50 text-sm font-semibold text-violet-700">{metric.symbol}</span>
      </div>
      <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums">{metric.value === null ? "—" : metric.value.toLocaleString("en-IN")}</p>
      <p className="mt-1 text-xs text-[var(--muted)]">{metric.detail}</p>
    </article>
  );
}

export default async function InstituteHomePage() {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const instituteId = membership.institute_id;
  const instituteName = membership.institutes?.name ?? "Your institute";
  const roleLabel = membership.role === "owner" ? "Institute owner" : "Institute admin";

  // Counts use the signed-in user's Supabase session and are explicitly scoped
  // to the verified active institute. RLS remains the final access boundary.
  const [students, teachers, admins, academicYears, courses, batches, enrollments] = await Promise.all([
    supabase.from("institute_members").select("id", { count: "exact", head: true }).eq("institute_id", instituteId).eq("role", "student").eq("status", "active"),
    supabase.from("institute_members").select("id", { count: "exact", head: true }).eq("institute_id", instituteId).eq("role", "teacher").eq("status", "active"),
    supabase.from("institute_members").select("id", { count: "exact", head: true }).eq("institute_id", instituteId).eq("role", "admin").eq("status", "active"),
    supabase.from("academic_years").select("id", { count: "exact", head: true }).eq("institute_id", instituteId),
    supabase.from("courses").select("id", { count: "exact", head: true }).eq("institute_id", instituteId),
    supabase.from("batches").select("id", { count: "exact", head: true }).eq("institute_id", instituteId),
    supabase.from("student_enrollments").select("id", { count: "exact", head: true }).eq("institute_id", instituteId).eq("status", "active")
  ]);

  const metrics: Metric[] = [
    { label: "Active students", value: students.error ? null : students.count ?? 0, detail: "Students in this institute", symbol: "ST" },
    { label: "Active teachers", value: teachers.error ? null : teachers.count ?? 0, detail: "Teaching team members", symbol: "TC" },
    { label: "Institute admins", value: admins.error ? null : admins.count ?? 0, detail: "Active admin members", symbol: "AD" },
    { label: "Academic years", value: academicYears.error ? null : academicYears.count ?? 0, detail: "Academic year records", symbol: "AY" },
    { label: "Courses", value: courses.error ? null : courses.count ?? 0, detail: "Courses configured", symbol: "CR" },
    { label: "Active enrolments", value: enrollments.error ? null : enrollments.count ?? 0, detail: "Current student enrolments", symbol: "EN" },
    { label: "Batches", value: batches.error ? null : batches.count ?? 0, detail: "Configured learning batches", symbol: "BT" }
  ];

  const firstLetter = instituteName.trim().charAt(0).toUpperCase() || "I";

  return (
    <main className="min-h-screen bg-[var(--background)] lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#111827] px-5 py-6 text-white lg:flex">
        <Link href="/institute" className="flex items-center gap-3" aria-label="AI Study Mate institute dashboard">
          <span className="grid size-10 place-items-center rounded-xl bg-violet-500 text-lg font-bold">A</span>
          <span><span className="block text-sm font-semibold tracking-tight">AI Study Mate</span><span className="mt-0.5 block text-[11px] text-slate-400">Institute workspace</span></span>
        </Link>
        <div className="mt-9 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-400/15 text-sm font-semibold text-violet-200">{firstLetter}</span>
            <span className="min-w-0"><span className="block truncate text-sm font-medium">{instituteName}</span><span className="mt-0.5 block text-xs capitalize text-slate-400">{membership.role}</span></span>
          </div>
        </div>
        <p className="mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
        <nav aria-label="Institute navigation" className="space-y-1">
          <Link href="/institute" aria-current="page" className="flex items-center gap-3 rounded-xl bg-violet-500/15 px-3 py-2.5 text-sm font-medium text-violet-200"><span aria-hidden="true">▦</span>Overview</Link>
          <Link href="/institute/invite" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.07] hover:text-white"><span aria-hidden="true">＋</span>People & invitations</Link>
          <Link href="/institute/academics" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.07] hover:text-white"><span aria-hidden="true">▤</span>Academic structure</Link>
          <Link href="/institute/enrolments" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.07] hover:text-white"><span aria-hidden="true">◎</span>Student enrolment</Link>
          <Link href="/institute/teaching" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.07] hover:text-white"><span aria-hidden="true">✦</span>Teacher assignments</Link>
          <Link href="/institute/people#activity" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.07] hover:text-white"><span aria-hidden="true">◷</span>Activity</Link>
          <Link href="/institute/readiness" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.07] hover:text-white"><span aria-hidden="true">✓</span>Pilot readiness</Link>
        </nav>
        <div className="mt-auto border-t border-white/10 pt-5">
          <form action={signOut}><button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-300 transition hover:bg-white/[0.07] hover:text-white"><span aria-hidden="true">↗</span>Sign out</button></form>
          <p className="mt-5 px-3 text-[10px] text-slate-500">Secure institute access</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="border-b border-[var(--border)] bg-white px-5 py-4 sm:px-8 lg:px-10">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--muted)]">Institute workspace / Overview</p>
              <h1 className="mt-1 truncate text-xl font-semibold tracking-tight sm:text-2xl">Dashboard</h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:inline-flex">Workspace active</span>
              <span className="grid size-10 place-items-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">{firstLetter}</span>
            </div>
          </div>
          <nav aria-label="Mobile institute navigation" className="mx-auto mt-4 flex max-w-7xl gap-2 overflow-x-auto pb-1 lg:hidden">
            <Link href="/institute" aria-current="page" className="shrink-0 rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">Overview</Link>
            <Link href="/institute/invite" className="shrink-0 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-medium">Invite</Link><Link href="/institute/people" className="shrink-0 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-medium">People</Link>
            <Link href="/institute/academics" className="shrink-0 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-medium">Academics</Link><Link href="/institute/enrolments" className="shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium">Enrolments</Link><Link href="/institute/teaching" className="shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium">Teaching</Link><Link href="/institute/readiness" className="shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium">Readiness</Link>
            <form action={signOut} className="shrink-0"><button className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium">Sign out</button></form>
          </nav>
        </header>

        <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9 lg:px-10">
          <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#27245f] via-[#4338a8] to-[#6258e8] p-6 text-white shadow-lg shadow-violet-900/10 sm:p-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-200">{roleLabel}</p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Welcome to {instituteName}</h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-violet-100">Your institute workspace is ready. Manage your people and academic operations from one place.</p>
              </div>
              <Link href="/institute/invite" className="inline-flex w-fit items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-semibold text-violet-800 shadow-sm transition hover:bg-violet-50">＋ Invite a member</Link>
            </div>
          </section>

          <section aria-labelledby="overview-heading" className="mt-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div><h2 id="overview-heading" className="text-base font-semibold">Institute overview</h2><p className="mt-1 text-sm text-[var(--muted)]">A live snapshot of records in your active institute.</p></div>
              <span className="text-xs text-[var(--muted)]">Counts update when you refresh</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
            </div>
          </section>

          <section className="mt-8 grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
            <article className="rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Get your institute started</h2><p className="mt-1 text-sm text-[var(--muted)]">Your workspace setup checklist.</p></div><span className="rounded-xl bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">Setup</span></div>
              <div className="mt-5 space-y-3">
                <Link href="/institute/invite" className="flex items-start gap-3 rounded-xl bg-[var(--background)] p-4"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-sm font-semibold text-violet-700">01</span><span className="min-w-0 flex-1"><span className="block text-sm font-medium">Invite your team</span><span className="mt-1 block text-xs leading-5 text-[var(--muted)]">Add teachers and students using institute-issued invitations.</span></span><span className="shrink-0 text-xs font-semibold text-violet-700">Open →</span></Link>
                <Link href="/institute/academics" className="flex items-start gap-3 rounded-xl bg-[var(--background)] p-4"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-sm font-semibold text-violet-700">02</span><span className="min-w-0 flex-1"><span className="block text-sm font-medium">Set up academic structure</span><span className="mt-1 block text-xs leading-5 text-[var(--muted)]">Create academic years, courses, classes, batches, subjects and topics.</span></span><span className="shrink-0 text-xs font-semibold text-violet-700">Open →</span></Link>
                <Link href="/institute/enrolments" className="flex items-start gap-3 rounded-xl bg-[var(--background)] p-4"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-sm font-semibold text-violet-700">03</span><span className="min-w-0 flex-1"><span className="block text-sm font-medium">Enrol your students</span><span className="mt-1 block text-xs leading-5 text-[var(--muted)]">Place active student members into their academic year, class and batch.</span></span><span className="shrink-0 text-xs font-semibold text-violet-700">Open →</span></Link>
              </div>
            </article>

            <aside className="rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6">
              <h2 className="font-semibold">Workspace details</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">Your current institute context.</p>
              <dl className="mt-5 space-y-4">
                <div><dt className="text-xs text-[var(--muted)]">Institute</dt><dd className="mt-1 break-words text-sm font-medium">{instituteName}</dd></div>
                <div><dt className="text-xs text-[var(--muted)]">Your role</dt><dd className="mt-1 text-sm font-medium capitalize">{membership.role}</dd></div>
                <div><dt className="text-xs text-[var(--muted)]">Workspace status</dt><dd className="mt-1 inline-flex items-center gap-2 text-sm font-medium"><span className="size-2 rounded-full bg-emerald-500" />Active</dd></div>
              </dl>
              <div className="mt-6 rounded-xl border border-violet-100 bg-violet-50 p-4"><p className="text-xs font-semibold text-violet-900">Your data stays scoped</p><p className="mt-1 text-xs leading-5 text-violet-800">This dashboard reads records for your verified active institute. Database policies continue to enforce access.</p></div>
            </aside>
          </section>

          <footer className="mt-9 border-t border-[var(--border)] pt-5 text-xs text-[var(--muted)]">AI Study Mate · Institute workspace</footer>
        </div>
      </div>
    </main>
  );
}
