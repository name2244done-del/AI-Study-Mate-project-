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
  const aiConfigured = process.env.AI_PROVIDER_APPROVED === "true" && Boolean(process.env.GEMINI_API_KEY);
  const { data: latestSession } = await supabase.from("ai_chat_sessions").select("id")
    .eq("institute_id", membership.institute_id).eq("user_id", userId).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  const { data: chatMessages } = latestSession
    ? await supabase.from("ai_chat_messages").select("role,content").eq("session_id", latestSession.id)
      .order("created_at", { ascending: false }).limit(30)
    : { data: [] as { role: "user" | "assistant"; content: string }[] };
  const resourceLinks = new Map<string, string>();
  await Promise.all(rows.map(async (material) => {
    const resourcePath = material.resource_path;
    if (!resourcePath) return;
    const { data } = await supabase.storage.from("learning-resources").createSignedUrl(resourcePath, 3600);
    if (data?.signedUrl) resourceLinks.set(material.id, data.signedUrl);
  }));
  const assignmentIds = [...new Set(rows.map(x=>x.assignment_id))];
  const { data: assignments } = assignmentIds.length
    ? await supabase.from("teacher_assignments").select("id,class_id,batch_id,subject_id").eq("institute_id", membership.institute_id).in("id", assignmentIds)
    : { data: [] as {id:string;class_id:string;batch_id:string|null;subject_id:string|null}[] };
  const classIds = [...new Set((assignments??[]).map(x=>x.class_id))];
  const { data: classes } = classIds.length ? await supabase.from("classes").select("id,name").eq("institute_id", membership.institute_id).in("id",classIds) : {data:[] as {id:string;name:string}[]};
  const classNames = new Map((classes??[]).map(x=>[x.id,x.name]));
  const assignmentMap = new Map((assignments??[]).map(x=>[x.id,x]));
  return <main className="mx-auto min-h-screen w-full max-w-5xl px-5 py-8">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5"><div><p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Student learning space</p><h1 className="mt-2 text-2xl font-semibold">Welcome to AI Study Mate</h1><p className="mt-1 text-sm text-[var(--muted)]">{membership.institutes?.name ?? "Your institute"}</p></div><form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium">Sign out</button></form></header>
    <AITeacherChat aiConfigured={aiConfigured} consentGiven={consentGiven} initialSessionId={latestSession?.id ?? null} initialMessages={[...(chatMessages ?? [])].reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content }))} />
    <nav aria-label="Learning tools" className="mt-5 flex flex-wrap gap-3"><Link href="/student/assessments" className="rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white">Practice assessments</Link><Link href="/student/progress" className="rounded-xl border border-[var(--border)] px-4 py-3 text-sm font-semibold">My progress</Link></nav>
    <section className="mt-8"><h2 className="text-lg font-semibold">Study materials</h2><p className="mt-1 text-sm text-[var(--muted)]">Published notes and topic outlines shared with your enrolled class.</p>
      {error?<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">Study materials are temporarily unavailable.</p>:null}
      <div className="mt-4 space-y-4">{rows.map(m=>{const a=assignmentMap.get(m.assignment_id);return <article key={m.id} className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-xs font-medium text-violet-700">{a?classNames.get(a.class_id)??"Your class":"Your class"}</p><h3 className="mt-2 text-lg font-semibold">{m.title}</h3>{m.summary?<p className="mt-2 text-sm text-[var(--muted)]">{m.summary}</p>:null}<div className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">{m.content}</div>{m.resource_path&&resourceLinks.get(m.id)?<a href={resourceLinks.get(m.id)} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">Open attached resource: {m.resource_filename??"Study file"}</a>:null}</article>})}{!error&&!rows.length?<div className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center"><p className="font-medium">No study materials yet</p><p className="mt-2 text-sm text-[var(--muted)]">Your teacher’s published notes will appear here.</p></div>:null}</div>
    </section>
  </main>;
}
