import Link from "next/link";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { createAcademicYear, createBatch, createClass, createCourse, createSubject, createTopic } from "./actions";

type Props = { searchParams: Promise<{ error?: string; created?: string }> };
export const dynamic = "force-dynamic";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="font-semibold">{title}</h2><div className="mt-4">{children}</div></section>;
}
function Field({ name, label, type = "text", required = true, maxLength }: { name: string; label: string; type?: string; required?: boolean; maxLength?: number }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium">{label}</span><input name={name} type={type} required={required} maxLength={maxLength} className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm" /></label>;
}

export default async function AcademicsPage({ searchParams }: Props) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const instituteId = membership.institute_id;
  const [years, courses, classes, batches, subjects, topics, params] = await Promise.all([
    supabase.from("academic_years").select("id,name,starts_on,ends_on,is_active").eq("institute_id", instituteId).order("starts_on", { ascending: false }),
    supabase.from("courses").select("id,name,code,status").eq("institute_id", instituteId).order("name"),
    supabase.from("classes").select("id,name,level,academic_year_id").eq("institute_id", instituteId).order("name"),
    supabase.from("batches").select("id,name,status,class_id").eq("institute_id", instituteId).order("name"),
    supabase.from("subjects").select("id,name,code").eq("institute_id", instituteId).order("name"),
    supabase.from("topics").select("id,title,subject_id,parent_topic_id,sort_order").eq("institute_id", instituteId).order("sort_order"),
    searchParams
  ]);
  if ([years,courses,classes,batches,subjects,topics].some((r) => r.error)) redirect("/institute?error=academics");
  const yearRows=years.data??[], courseRows=courses.data??[], classRows=classes.data??[], batchRows=batches.data??[], subjectRows=subjects.data??[], topicRows=topics.data??[];
  const yearNames=new Map(yearRows.map(x=>[x.id,x.name]));
  const classNames=new Map(classRows.map(x=>[x.id,x.name]));
  const subjectNames=new Map(subjectRows.map(x=>[x.id,x.name]));

  return <main className="min-h-screen bg-[var(--background)] px-5 py-8 sm:px-8"><div className="mx-auto max-w-6xl">
    <Link href="/institute" className="text-sm font-medium text-violet-700 hover:underline">← Dashboard</Link>
    <div className="mt-5"><p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Institute workspace</p><h1 className="mt-2 text-3xl font-semibold">Academic structure</h1><p className="mt-2 text-sm text-[var(--muted)]">Create institute-scoped academic years, courses, classes, batches, subjects and topics.</p></div>
    {params.created ? <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Record created.</p> : null}
    {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Could not save this record. Check the fields and ensure the selected parent belongs to this institute.</p> : null}
    <div className="mt-7 grid gap-5 md:grid-cols-2">
      <Panel title="Academic years"><form action={createAcademicYear} className="grid gap-3 sm:grid-cols-2"><Field name="name" label="Year name" maxLength={80}/><Field name="starts_on" label="Start date" type="date"/><Field name="ends_on" label="End date" type="date"/><button className="self-end rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white">Add year</button></form><ul className="mt-4 space-y-2 text-sm">{yearRows.map(x=><li key={x.id} className="flex justify-between gap-3 border-t border-[var(--border)] pt-2"><span>{x.name}</span><span className="text-xs text-[var(--muted)]">{x.starts_on} – {x.ends_on}</span></li>)}</ul></Panel>
      <Panel title="Courses"><form action={createCourse} className="grid gap-3"><Field name="name" label="Course name" maxLength={160}/><Field name="code" label="Course code (optional)" required={false} maxLength={40}/><Field name="description" label="Description (optional)" required={false} maxLength={500}/><button className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white">Add course</button></form><ul className="mt-4 space-y-2 text-sm">{courseRows.map(x=><li key={x.id} className="border-t border-[var(--border)] pt-2">{x.name}{x.code ? <span className="ml-2 text-xs text-[var(--muted)]">{x.code}</span> : null}<span className="ml-2 text-xs text-[var(--muted)]">{x.status}</span></li>)}</ul></Panel>
      <Panel title="Classes"><form action={createClass} className="grid gap-3"><Field name="name" label="Class name" maxLength={100}/><Field name="level" label="Level (optional)" required={false} maxLength={60}/><label className="block"><span className="mb-1.5 block text-xs font-medium">Academic year</span><select name="academic_year_id" required className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Select year</option>{yearRows.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><button disabled={!yearRows.length} className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Add class</button></form><ul className="mt-4 space-y-2 text-sm">{classRows.map(x=><li key={x.id} className="border-t border-[var(--border)] pt-2">{x.name}<span className="ml-2 text-xs text-[var(--muted)]">{yearNames.get(x.academic_year_id)??"Year"}</span></li>)}</ul></Panel>
      <Panel title="Batches"><form action={createBatch} className="grid gap-3"><Field name="name" label="Batch name" maxLength={100}/><label className="block"><span className="mb-1.5 block text-xs font-medium">Class</span><select name="class_id" required className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Select class</option>{classRows.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><button disabled={!classRows.length} className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Add batch</button></form><ul className="mt-4 space-y-2 text-sm">{batchRows.map(x=><li key={x.id} className="border-t border-[var(--border)] pt-2">{x.name}<span className="ml-2 text-xs text-[var(--muted)]">{classNames.get(x.class_id)??"Class"} · {x.status}</span></li>)}</ul></Panel>
      <Panel title="Subjects"><form action={createSubject} className="grid gap-3"><Field name="name" label="Subject name" maxLength={120}/><Field name="code" label="Subject code (optional)" required={false} maxLength={40}/><button className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white">Add subject</button></form><ul className="mt-4 space-y-2 text-sm">{subjectRows.map(x=><li key={x.id} className="border-t border-[var(--border)] pt-2">{x.name}{x.code ? <span className="ml-2 text-xs text-[var(--muted)]">{x.code}</span> : null}</li>)}</ul></Panel>
      <Panel title="Topics"><form action={createTopic} className="grid gap-3"><Field name="title" label="Topic title" maxLength={200}/><label className="block"><span className="mb-1.5 block text-xs font-medium">Subject</span><select name="subject_id" required className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Select subject</option>{subjectRows.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="block"><span className="mb-1.5 block text-xs font-medium">Parent topic (optional)</span><select name="parent_topic_id" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Top-level topic</option>{topicRows.map(x=><option key={x.id} value={x.id}>{subjectNames.get(x.subject_id)} · {x.title}</option>)}</select></label><Field name="sort_order" label="Display order" type="number" required={false}/><button disabled={!subjectRows.length} className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Add topic</button></form><ul className="mt-4 space-y-2 text-sm">{topicRows.map(x=><li key={x.id} className="border-t border-[var(--border)] pt-2">{x.title}<span className="ml-2 text-xs text-[var(--muted)]">{subjectNames.get(x.subject_id)??"Subject"}</span></li>)}</ul></Panel>
    </div>
    <p className="mt-5 text-xs text-[var(--muted)]">All records are written using the signed-in session and institute-scoped RLS. Composite database foreign keys prevent cross-institute parent references.</p>
  </div></main>;
}
