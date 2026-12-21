import Link from "next/link";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { createAdminClient } from "@/lib/supabase/admin";
import { enrolStudent } from "./actions";

type Props = { searchParams: Promise<{ error?: string; created?: string }> };
export const dynamic = "force-dynamic";

export default async function EnrolmentsPage({ searchParams }: Props) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const instituteId = membership.institute_id;
  const [members, years, classes, batches, enrollments, params] = await Promise.all([
    supabase.from("institute_members").select("user_id").eq("institute_id", instituteId).eq("role", "student").eq("status", "active"),
    supabase.from("academic_years").select("id,name").eq("institute_id", instituteId).order("starts_on", { ascending: false }),
    supabase.from("classes").select("id,name,academic_year_id").eq("institute_id", instituteId).order("name"),
    supabase.from("batches").select("id,name,class_id").eq("institute_id", instituteId).eq("status", "active").order("name"),
    supabase.from("student_enrollments").select("id,student_user_id,academic_year_id,class_id,batch_id,status,enrolled_at").eq("institute_id", instituteId).order("enrolled_at", { ascending: false }),
    searchParams
  ]);
  if ([members,years,classes,batches,enrollments].some((r)=>r.error)) redirect("/institute?error=enrolments");
  const memberRows=members.data??[], yearRows=years.data??[], classRows=classes.data??[], batchRows=batches.data??[], enrollmentRows=enrollments.data??[];
  const admin=createAdminClient();
  const ids=[...new Set([...memberRows.map(x=>x.user_id),...enrollmentRows.map(x=>x.student_user_id)])];
  const {data:profiles}=ids.length ? await admin.from("profiles").select("user_id,display_name").in("user_id",ids) : {data:[] as {user_id:string;display_name:string|null}[]};
  const names=new Map((profiles??[]).map(p=>[p.user_id,p.display_name?.trim()||"Student"]));
  const yearNames=new Map(yearRows.map(x=>[x.id,x.name]));
  const classNames=new Map(classRows.map(x=>[x.id,x.name]));
  const batchNames=new Map(batchRows.map(x=>[x.id,x.name]));

  return <main className="min-h-screen bg-[var(--background)] px-5 py-8 sm:px-8"><div className="mx-auto max-w-6xl">
    <Link href="/institute" className="text-sm font-medium text-violet-700 hover:underline">← Dashboard</Link>
    <div className="mt-5"><p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Institute workspace</p><h1 className="mt-2 text-3xl font-semibold">Student enrolment</h1><p className="mt-2 text-sm text-[var(--muted)]">Enrol active student members into this institute&apos;s academic year, class and optional batch.</p></div>
    {params.created ? <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Student enrolled successfully.</p> : null}
    {params.error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{params.error==="duplicate"?"This student is already enrolled in that class and academic year.":"Could not complete enrolment. Verify the student and academic selections belong to this institute."}</p> : null}
    <section className="mt-7 rounded-2xl border border-[var(--border)] bg-white p-5">
      <h2 className="font-semibold">Add enrolment</h2>
      <form action={enrolStudent} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-xs font-medium">Active student</span><select name="student_user_id" required className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Select student</option>{memberRows.map(x=><option key={x.user_id} value={x.user_id}>{names.get(x.user_id)??"Student"}</option>)}</select></label>
        <label className="block"><span className="mb-1.5 block text-xs font-medium">Academic year</span><select name="academic_year_id" required className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Select year</option>{yearRows.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="block"><span className="mb-1.5 block text-xs font-medium">Class</span><select name="class_id" required className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Select class</option>{classRows.map(x=><option key={x.id} value={x.id}>{x.name} · {yearNames.get(x.academic_year_id)??"Year"}</option>)}</select></label>
        <label className="block"><span className="mb-1.5 block text-xs font-medium">Batch (optional)</span><select name="batch_id" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">No batch</option>{batchRows.map(x=><option key={x.id} value={x.id}>{x.name} · {classNames.get(x.class_id)??"Class"}</option>)}</select></label>
        <button disabled={!memberRows.length||!yearRows.length||!classRows.length} className="rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40 sm:col-span-2">Enrol student</button>
      </form>
      {!memberRows.length ? <p className="mt-3 text-xs text-[var(--muted)]">Invite and activate students before enrolling them.</p> : null}
    </section>
    <section className="mt-6 overflow-hidden rounded-2xl border border-[var(--border)] bg-white">
      <div className="border-b border-[var(--border)] p-5"><h2 className="font-semibold">Current enrolments</h2><p className="mt-1 text-xs text-[var(--muted)]">{enrollmentRows.length} records in this institute</p></div>
      <div className="divide-y divide-[var(--border)]">{enrollmentRows.map(x=><div key={x.id} className="flex flex-wrap items-center justify-between gap-2 p-4 sm:px-5"><div><p className="text-sm font-medium">{names.get(x.student_user_id)??"Student account"}</p><p className="mt-1 text-xs text-[var(--muted)]">{yearNames.get(x.academic_year_id)??"Year"} · {classNames.get(x.class_id)??"Class"}{x.batch_id ? ` · ${batchNames.get(x.batch_id)??"Batch"}` : ""}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs capitalize">{x.status}</span></div>)}{!enrollmentRows.length ? <p className="p-8 text-center text-sm text-[var(--muted)]">No students enrolled yet.</p>:null}</div>
    </section>
    <p className="mt-4 text-xs text-[var(--muted)]">Server-side checks verify the active administrator, active student membership, academic year and class scope. Composite foreign keys and the database enrollment trigger enforce tenant and student-role integrity.</p>
  </div></main>;
}
