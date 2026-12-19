import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { saveLearningMaterial, publishLearningMaterial, archiveLearningMaterial, uploadLearningResource, removeLearningResource } from "./actions";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ error?: string; saved?: string; published?: string; archived?: string }> };

export default async function TeacherHomePage({ searchParams }: Props) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  const [assignments, materials, params] = await Promise.all([
    supabase.from("teacher_assignments").select("id,class_id,batch_id,subject_id").eq("institute_id", membership.institute_id).eq("teacher_user_id", userId).order("created_at", { ascending: false }),
    supabase.from("learning_materials").select("id,assignment_id,title,summary,content,status,version,updated_at,resource_path,resource_filename,resource_size").eq("institute_id", membership.institute_id).eq("created_by", userId).order("updated_at", { ascending: false }),
    searchParams
  ]);
  const assignmentRows = assignments.data ?? [];
  const [classes, batches, subjects] = await Promise.all([
    assignmentRows.length ? supabase.from("classes").select("id,name").eq("institute_id", membership.institute_id).in("id", [...new Set(assignmentRows.map(x=>x.class_id))]) : Promise.resolve({data:[] as {id:string;name:string}[]}),
    assignmentRows.some(x=>x.batch_id) ? supabase.from("batches").select("id,name").eq("institute_id", membership.institute_id).in("id", [...new Set(assignmentRows.flatMap(x=>x.batch_id?[x.batch_id]:[]))]) : Promise.resolve({data:[] as {id:string;name:string}[]}),
    assignmentRows.some(x=>x.subject_id) ? supabase.from("subjects").select("id,name").eq("institute_id", membership.institute_id).in("id", [...new Set(assignmentRows.flatMap(x=>x.subject_id?[x.subject_id]:[]))]) : Promise.resolve({data:[] as {id:string;name:string}[]})
  ]);
  const classNames = new Map((classes.data??[]).map(x=>[x.id,x.name]));
  const batchNames = new Map((batches.data??[]).map(x=>[x.id,x.name]));
  const subjectNames = new Map((subjects.data??[]).map(x=>[x.id,x.name]));
  const label = (a: typeof assignmentRows[number]) => [classNames.get(a.class_id)??"Class", a.batch_id?batchNames.get(a.batch_id):"All batches", a.subject_id?subjectNames.get(a.subject_id):"All subjects"].join(" · ");
  const materialRows = materials.data ?? [];
  const resourceLinks = new Map<string, string>();
  await Promise.all(materialRows.map(async (material) => {
    const resourcePath = material.resource_path;
    if (!resourcePath) return;
    const { data } = await supabase.storage.from("learning-resources").createSignedUrl(resourcePath, 3600);
    if (data?.signedUrl) resourceLinks.set(material.id, data.signedUrl);
  }));
  return <main className="min-h-screen bg-[var(--background)] px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5"><div><p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Teacher workspace</p><h1 className="mt-2 text-2xl font-semibold">Welcome to AI Study Mate</h1><p className="mt-1 text-sm text-[var(--muted)]">{membership.institutes?.name ?? "Your institute"}</p><Link href="/teacher/assessments" className="mt-3 inline-flex rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">Manage assessments & quizzes →</Link></div><form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium">Sign out</button></form></header>
    {params.saved || params.published || params.archived ? <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Your learning material was updated.</p> : null}
    {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Could not save this material. Check the selected assignment and required fields.</p> : null}
    <section className="mt-7"><div className="flex items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Your teaching assignments</h2><p className="mt-1 text-sm text-[var(--muted)]">Classes and subjects assigned by your institute.</p></div><span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">{assignmentRows.length} assignments</span></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{assignmentRows.map(a=><article key={a.id} className="rounded-2xl border border-[var(--border)] bg-white p-4"><p className="text-sm font-semibold">{classNames.get(a.class_id)??"Assigned class"}</p><p className="mt-2 text-xs text-[var(--muted)]">{label(a)}</p></article>)}{!assignmentRows.length?<p className="rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted)] sm:col-span-2 lg:col-span-3">No teaching assignments yet. Ask your institute owner or admin to assign your class and subject.</p>:null}</div>
    </section>
    <section className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="font-semibold">Create study material</h2><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Create notes or topic explanations for one of your assigned classes. New material starts as a draft.</p>
        <form action={saveLearningMaterial} className="mt-4 space-y-3">
          <label className="block text-xs font-medium">Teaching assignment<select name="assignment_id" required className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Select assignment</option>{assignmentRows.map(a=><option key={a.id} value={a.id}>{label(a)}</option>)}</select></label>
          <label className="block text-xs font-medium">Title<input name="title" required minLength={2} maxLength={180} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm"/></label>
          <label className="block text-xs font-medium">Short summary (optional)<textarea name="summary" rows={2} maxLength={600} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm"/></label>
          <label className="block text-xs font-medium">Study notes / topic outline<textarea name="content" required minLength={1} maxLength={50000} rows={9} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm" placeholder="Write explanations, key points, examples and revision notes…"/></label>
          <button disabled={!assignmentRows.length} className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Save draft</button>
        </form>
      </div>
      <div className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="font-semibold">Your learning materials</h2><p className="mt-1 text-xs text-[var(--muted)]">Publish makes the material visible only to students enrolled in the assigned class and batch.</p>
        <div className="mt-4 space-y-3">{materialRows.map(m=><article key={m.id} className="rounded-xl border border-[var(--border)] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-semibold">{m.title}</h3><p className="mt-1 text-xs text-[var(--muted)]">{label(assignmentRows.find(a=>a.id===m.assignment_id)??{id:m.assignment_id,class_id:"",batch_id:null,subject_id:null})}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium capitalize">{m.status} · v{m.version}</span></div>{m.summary?<p className="mt-2 text-xs text-[var(--muted)]">{m.summary}</p>:null}<p className="mt-3 line-clamp-3 whitespace-pre-wrap text-xs leading-5 text-slate-600">{m.content}</p><details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-violet-700">Edit material</summary><form action={saveLearningMaterial} className="mt-3 space-y-2"><input type="hidden" name="id" value={m.id}/><label className="block text-xs font-medium">Assignment<select name="assignment_id" defaultValue={m.assignment_id} required className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-2 py-2">{assignmentRows.map(a=><option key={a.id} value={a.id}>{label(a)}</option>)}</select></label><label className="block text-xs font-medium">Title<input name="title" defaultValue={m.title} required minLength={2} maxLength={180} className="mt-1 w-full rounded-lg border border-[var(--border)] px-2 py-2"/></label><label className="block text-xs font-medium">Summary<textarea name="summary" defaultValue={m.summary??""} rows={2} maxLength={600} className="mt-1 w-full rounded-lg border border-[var(--border)] px-2 py-2"/></label><label className="block text-xs font-medium">Content<textarea name="content" defaultValue={m.content} required rows={6} maxLength={50000} className="mt-1 w-full rounded-lg border border-[var(--border)] px-2 py-2"/></label><button className="rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white">Save new version</button></form></details>{m.resource_path?<div className="mt-3 flex flex-wrap items-center gap-2"><a href={resourceLinks.get(m.id)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-violet-700 underline">{m.resource_filename??"Open resource"} · {Math.ceil((m.resource_size??0)/1024)} KB</a><form action={removeLearningResource}><input type="hidden" name="material_id" value={m.id}/><button className="text-xs text-rose-700 underline">Remove file</button></form></div>:null}<form action={uploadLearningResource} encType="multipart/form-data" className="mt-3 flex flex-wrap items-center gap-2"><input type="hidden" name="material_id" value={m.id}/><input type="file" name="resource" required accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,application/pdf,image/png,image/jpeg,image/webp,text/plain" className="min-w-0 flex-1 text-xs"/><button className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium">Upload file</button><span className="w-full text-[11px] text-[var(--muted)]">PDF, JPG, PNG, WebP or TXT · max 10 MB · private access</span></form><div className="mt-3 flex flex-wrap gap-2">{m.status!=="published"?<form action={publishLearningMaterial}><input type="hidden" name="id" value={m.id}/><button className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white">Publish</button></form>:null}{m.status!=="archived"?<form action={archiveLearningMaterial}><input type="hidden" name="id" value={m.id}/><button className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium">Archive</button></form>:null}</div></article>)}{!materialRows.length?<p className="rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted)]">You have not created any materials yet.</p>:null}</div>
      </div>
    </section>
  </div></main>;
}
