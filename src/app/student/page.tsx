import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import AITeacherChat from "./ai-teacher-chat";

export const dynamic = "force-dynamic";

export default async function StudentHomePage() {
  const { supabase, membership, userId } = await requireInstituteRole(["student"]);
  const { data: materials, error } = await supabase.from("learning_materials")
    .select("id,title,summary,content,published_at,assignment_id,resource_path,resource_filename")
    .eq("institute_id", membership.institute_id).eq("status", "published")
    .order("published_at", { ascending: false });
  const rows = materials ?? [];
  const { data: consentRows } = await supabase.from("consent_records").select("status")
    .eq("institute_id", membership.institute_id).eq("user_id", userId)
    .eq("consent_type", "ai_tutoring").order("recorded_at", { ascending: false }).limit(1);
  const consentGiven = consentRows?.[0]?.status === "granted";
  const aiConfigured = false;
  const { data: latestSession } = await supabase.from("ai_chat_sessions").select("id")
    .eq("institute_id", membership.institute_id).eq("user_id", userId).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  const { data: chatMessages } = latestSession
    ? await supabase.from("ai_chat_messages").select("role,content").eq("session_id", latestSession.id)
      .order("created_at", { ascending: false }).limit(30)
    : { data: [] as { role: "user" | "assistant"; content: string }[] };
  const resourceLinks = new Map<string, string>();
  await Promise.all(rows.map(async (material) => {
    if (!material.resource_path) return;
    const { data } = await supabase.storage.from("learning-resources").createSignedUrl(material.resource_path, 3600);
    if (data?.signedUrl) resourceLinks.set(material.id, data.signedUrl);
  }));
  const assignmentIds = [...new Set(rows.map((x) => x.assignment_id))];
  const { data: assignments } = assignmentIds.length
    ? await supabase.from("teacher_assignments").select("id,class_id,batch_id,subject_id").eq("institute_id", membership.institute_id).in("id", assignmentIds)
    : { data: [] as { id: string; class_id: string; batch_id: string | null; subject_id: string | null }[] };
  const classIds = [...new Set((assignments ?? []).map((x) => x.class_id))];
  const { data: classes } = classIds.length
    ? await supabase.from("classes").select("id,name").eq("institute_id", membership.institute_id).in("id", classIds)
    : { data: [] as { id: string; name: string }[] };
  const classNames = new Map((classes ?? []).map((x) => [x.id, x.name]));
  const assignmentMap = new Map((assignments ?? []).map((x) => [x.id, x]));

  return (
    <main className="min-h-screen">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--border)] bg-white/90 p-5 shadow-[var(--shadow-card)] backdrop-blur sm:px-7">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--accent)] text-lg font-bold text-white shadow-lg shadow-violet-900/15">A</span>
            <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-[.16em] text-violet-700">Student learning space</span><span className="mt-1 block truncate text-lg font-bold tracking-tight">AI Study Mate</span><span className="block truncate text-xs text-[var(--muted)]">{membership.institutes?.name ?? "Your institute"}</span></span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 sm:inline-flex">Institute access active</span>
            <form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold transition hover:border-violet-300 hover:bg-violet-50">Sign out</button></form>
          </div>
        </header>

        <section className="mt-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#211d56] via-[#40369b] to-[#6258e8] p-6 text-white shadow-xl shadow-violet-950/10 sm:p-9">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-200">Your learning journey</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Welcome to AI Study Mate</h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-indigo-100/80 sm:text-base">A focused space to learn, practise and grow—with your institute’s notes, assessments and progress tools together in one place.</p>
            <nav aria-label="Learning tools" className="mt-6 flex flex-wrap gap-3">
              <Link href="/student/assessments" className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-indigo-900 shadow-sm transition hover:-translate-y-0.5">Practice assessments <span aria-hidden="true">→</span></Link>
              <Link href="/student/progress" className="rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15">View my progress</Link>
            </nav>
          </div>
        </section>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between"><p className="text-sm font-semibold">Study materials</p><span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-lg text-amber-700">▤</span></div>
            <p className="mt-3 text-3xl font-bold tabular-nums">{rows.length}</p><p className="mt-1 text-xs text-[var(--muted)]">Published resources available to your class</p>
          </article>
          <article className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between"><p className="text-sm font-semibold">AI Teacher</p><span className="grid size-10 place-items-center rounded-xl bg-violet-50 text-lg text-violet-700">✦</span></div>
            <p className="mt-3 text-sm font-bold text-amber-700">Temporarily unavailable</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Student-safe provider review is pending. Your existing private chat history remains available below.</p>
          </article>
        </div>

        <section className="mt-7">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">Personal learning assistant</p><h2 className="mt-1 text-xl font-bold tracking-tight">AI Teacher</h2></div><span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">Provider review pending</span></div>
          <AITeacherChat aiConfigured={aiConfigured} consentGiven={consentGiven} initialSessionId={latestSession?.id ?? null} initialMessages={[...(chatMessages ?? [])].reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content }))} />
        </section>

        <section className="mt-9">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">From your teachers</p><h2 className="mt-1 text-xl font-bold tracking-tight">Study materials</h2><p className="mt-1 text-sm text-[var(--muted)]">Published notes and topic outlines shared with your enrolled class.</p></div></div>
          {error ? <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Study materials are temporarily unavailable. Please try again later.</p> : null}
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((m) => {
              const assignment = assignmentMap.get(m.assignment_id);
              const className = assignment ? classNames.get(assignment.class_id) ?? "Your class" : "Your class";
              return <article key={m.id} className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">{className}</span><span className="text-xs text-[var(--muted)]">{m.published_at ? new Date(m.published_at).toLocaleDateString("en-IN") : ""}</span></div>
                <h3 className="mt-4 text-lg font-bold tracking-tight">{m.title}</h3>
                {m.summary ? <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{m.summary}</p> : null}
                <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">{m.content}</div>
                {m.resource_path && resourceLinks.get(m.id) ? <a href={resourceLinks.get(m.id)} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-50 px-3.5 py-2.5 text-xs font-bold text-violet-700 transition hover:bg-violet-100">Open attached resource <span aria-hidden="true">↗</span> <span className="max-w-40 truncate font-medium">{m.resource_filename ?? "Study file"}</span></a> : null}
              </article>;
            })}
          </div>
          {!error && !rows.length ? <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white/70 p-9 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-violet-50 text-xl text-violet-700">▤</span><p className="mt-4 font-bold">Your study library is ready for new notes</p><p className="mt-2 text-sm text-[var(--muted)]">When your teacher publishes materials for your class, they will appear here.</p></div> : null}
        </section>
        <footer className="mt-10 border-t border-[var(--border)] py-5 text-center text-xs text-[var(--muted)]">AI Study Mate · Learn at your pace · Your learning data stays within your institute access.</footer>
      </div>
    </main>
  );
}
