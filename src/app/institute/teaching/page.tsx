import Link from "next/link";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";\nimport { createAdminClient } from "@/lib/supabase/admin";
import { assignTeacher, removeTeacherAssignment } from "./actions";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ error?: string; created?: string; changed?: string }> };

export default async function TeachingAssignmentsPage({ searchParams }: Props) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const instituteId = membership.institute_id;
  const [members, classes, batches, subjects, assignments, params] = await Promise.all([
    supabase.from("institute_members").select("user_id,role,status").eq("institute_id", instituteId).eq("role", "teacher").eq("status", "active"),
    supabase.from("classes").select("id,name").eq("institute_id", instituteId).order("name"),
    supabase.from("batches").select("id,name,class_id").eq("institute_id", instituteId).eq("status", "active").order("name"),
    supabase.from("subjects").select("id,name").eq("institute_id", instituteId).order("name"),
    supabase.from("teacher_assignments").select("id,teacher_user_id,class_id,batch_id,subject_id,classes(name),batches(name),subjects(name)").eq("institute_id", instituteId).order("created_at", { ascending: false }),
    searchParams
  ]);
  if ([members,classes,batches,subjects,assignments].some(x => x.error)) redirect("/institute?error=teaching");
  const teacherIds = (members.data ?? []).map(x => x.user_id);
  const admin = createAdminClient();\n  const { data: profiles } = teacherIds.length ? await admin.from("profiles").select("user_id,display_name").in("user_id", teacherIds) : { data: [] as {user_id:string;display_name:string|null}[] };
  const names = new Map((profiles ?? []).map(x => [x.user_id, x.display_name || "Teacher"]));
  const classNames = new Map((classes.data ?? []).map(x => [x.id, x.name]));
  const batchNames = new Map((batches.data ?? []).map(x => [x.id, x.name]));
  const subjectNames = new Map((subjects.data ?? []).map(x => [x.id, x.name]));
  return <main className="min-h-screen bg-[var(--background)] px-5 py-8 sm:px-8"><div className="mx-auto max-w-5xl">
    <Link href="/institute" className="text-sm font-medium text-violet-700 hover:underline">← Dashboard</Link>
    <div className="mt-5"><p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Institute workspace</p><h1 className="mt-2 text-3xl font-semibold">Teacher assignments</h1><p className="mt-2 text-sm text-[var(--muted)]">Connect active teachers with the classes, batches and subjects they teach.</p></div>
    {params.created || params.changed ? <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Assignment updated.</p> : null}
    {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Could not save this assignment. Check that all selected records belong to this institute.</p> : null}
    <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6"><h2 className="font-semibold">Assign a teacher</h2>
      <form action={assignTeacher} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm"><span className="mb-1.5 block text-xs font-medium">Teacher</span><select name="teacher_user_id" required className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5"><option value="">Select teacher</option>{(members.data??[]).map(x=><option key={x.user_id} value={x.user_id}>{names.get(x.user_id)??"Teacher"}</option>)}</select></label>
        <label className="text-sm"><span className="mb-1.5 block text-xs font-medium">Class</span><select name="class_id" required className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5"><option value="">Select class</option>{(classes.data??[]).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="text-sm"><span className="mb-1.5 block text-xs font-medium">Batch (optional)</span><select name="batch_id" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5"><option value="">All batches in class</option>{(batches.data??[]).map(x=><option key={x.id} value={x.id}>{classNames.get(x.class_id)} · {x.name}</option>)}</select></label>
        <label className="text-sm"><span className="mb-1.5 block text-xs font-medium">Subject (optional)</span><select name="subject_id" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5"><option value="">All subjects</option>{(subjects.data??[]).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <button disabled={!members.data?.length || !classes.data?.length} className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40 sm:col-span-2">Create assignment</button>
      </form>
      {!members.data?.length ? <p className="mt-3 text-xs text-[var(--muted)]">Invite and activate at least one teacher first.</p> : null}
    </section>
    <section className="mt-6 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6"><h2 className="font-semibold">Current assignments</h2>
      <div className="mt-4 space-y-3">{(assignments.data??[]).map(x=><article key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-4"><div><p className="text-sm font-semibold">{names.get(x.teacher_user_id)??"Teacher"}</p><p className="mt-1 text-xs text-[var(--muted)]">{classNames.get(x.class_id)??"Class"} · {x.batch_id ? batchNames.get(x.batch_id) : "All batches"} · {x.subject_id ? subjectNames.get(x.subject_id) : "All subjects"}</p></div><form action={removeTeacherAssignment}><input type="hidden" name="id" value={x.id}/><button className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium">Remove</button></form></article>)}
      {!assignments.data?.length ? <p className="py-5 text-sm text-[var(--muted)]">No teacher assignments yet.</p> : null}</div>
    </section>
  </div></main>;
}
