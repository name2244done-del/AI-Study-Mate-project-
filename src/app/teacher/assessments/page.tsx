import Link from "next/link";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { AssessmentBuilder } from "./assessment-builder";
import { signOut } from "@/app/login/actions";

export const dynamic="force-dynamic";

export default async function TeacherAssessmentsPage() {
  const {supabase,userId,membership}=await requireInstituteRole(["teacher"]);
  const {data:assignments}=await supabase.from("teacher_assignments").select("id,class_id,batch_id,subject_id")
    .eq("institute_id",membership.institute_id).eq("teacher_user_id",userId).order("created_at",{ascending:false});
  const rows=assignments??[];
  const [classes,batches,subjects,assessments]=await Promise.all([
    rows.length?supabase.from("classes").select("id,name").eq("institute_id",membership.institute_id).in("id",[...new Set(rows.map(x=>x.class_id))]):Promise.resolve({data:[] as {id:string;name:string}[]}),
    rows.some(x=>x.batch_id)?supabase.from("batches").select("id,name").eq("institute_id",membership.institute_id).in("id",rows.flatMap(x=>x.batch_id?[x.batch_id]:[])):Promise.resolve({data:[] as {id:string;name:string}[]}),
    rows.some(x=>x.subject_id)?supabase.from("subjects").select("id,name").eq("institute_id",membership.institute_id).in("id",rows.flatMap(x=>x.subject_id?[x.subject_id]:[])):Promise.resolve({data:[] as {id:string;name:string}[]}),
    supabase.from("assessments").select("id,title,status,assignment_id,created_at,max_attempts").eq("institute_id",membership.institute_id).eq("created_by",userId).order("created_at",{ascending:false})
  ]);
  const classNames=new Map((classes.data??[]).map(x=>[x.id,x.name]));
  const batchNames=new Map((batches.data??[]).map(x=>[x.id,x.name]));
  const subjectNames=new Map((subjects.data??[]).map(x=>[x.id,x.name]));
  const assignmentOptions=rows.map(a=>({id:a.id,label:[classNames.get(a.class_id)??"Class",a.batch_id?batchNames.get(a.batch_id):"All batches",a.subject_id?subjectNames.get(a.subject_id):"All subjects"].join(" · ")}));
  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-7 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5"><div><Link href="/teacher" className="text-sm font-medium text-violet-700">← Teacher workspace</Link><h1 className="mt-2 text-2xl font-semibold">Assessments & quizzes</h1><p className="mt-1 text-sm text-[var(--muted)]">{membership.institutes?.name??"Your institute"}</p></div><form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm">Sign out</button></form></header>
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]"><AssessmentBuilder assignments={assignmentOptions}/><section className="rounded-2xl border border-[var(--border)] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Published assessments</h2><Link href="/teacher/assessments/results" className="text-xs font-semibold text-violet-700">View class progress →</Link></div><p className="mt-1 text-xs text-[var(--muted)]">Students in the assigned class can see published quizzes.</p><div className="mt-4 space-y-3">{(assessments.data??[]).map(a=><article key={a.id} className="rounded-xl border border-[var(--border)] p-4"><h3 className="text-sm font-semibold">{a.title}</h3><p className="mt-1 text-xs text-[var(--muted)]">{assignmentOptions.find(x=>x.id===a.assignment_id)?.label??"Assignment"} · {a.max_attempts} attempts</p><span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">{a.status}</span></article>)}{!assessments.data?.length?<p className="rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted)]">No assessments yet. Create one using the form.</p>:null}</div></section></div>
  </main>;
}
