import Link from "next/link";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { signOut } from "@/app/login/actions";

export const dynamic="force-dynamic";

export default async function TeacherAssessmentResultsPage() {
  const {supabase,userId,membership}=await requireInstituteRole(["teacher"]);
  const {data:assessments}=await supabase.from("assessments").select("id,title")
    .eq("institute_id",membership.institute_id).eq("created_by",userId);
  const rows=assessments??[];
  const ids=rows.map(x=>x.id);
  const {data:attempts}=ids.length?await supabase.from("assessment_attempts").select("assessment_id,score,max_score")
    .eq("institute_id",membership.institute_id).in("assessment_id",ids):{data:[] as {assessment_id:string;score:number;max_score:number}[]};
  const summaries=rows.map(a=>{
    const group=(attempts??[]).filter(x=>x.assessment_id===a.id);
    const earned=group.reduce((sum,x)=>sum+x.score,0);
    const possible=group.reduce((sum,x)=>sum+x.max_score,0);
    return {id:a.id,title:a.title,count:group.length,percentage:possible?Math.round(earned/possible*100):null};
  });
  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-7 sm:px-8"><header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5"><div><Link href="/teacher/assessments" className="text-sm font-medium text-violet-700">← Assessments</Link><h1 className="mt-2 text-2xl font-semibold">Class progress overview</h1><p className="mt-1 text-sm text-[var(--muted)]">{membership.institutes?.name??"Your institute"}</p></div><form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm">Sign out</button></form></header><p className="mt-5 text-sm text-[var(--muted)]">This view shows aggregate results for your assigned assessments. It does not list individual student answers or chat content.</p><section className="mt-5 space-y-3">{summaries.map(s=><article key={s.id} className="rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="font-semibold">{s.title}</h2><div className="mt-3 grid gap-3 sm:grid-cols-2"><div><p className="text-xs text-[var(--muted)]">Submitted attempts</p><p className="mt-1 text-xl font-semibold">{s.count}</p></div><div><p className="text-xs text-[var(--muted)]">Overall points percentage</p><p className="mt-1 text-xl font-semibold">{s.percentage===null?"No attempts yet":String(s.percentage)+"%"}</p></div></div></article>)}{!summaries.length?<p className="rounded-xl border border-dashed border-[var(--border)] p-6 text-sm text-[var(--muted)]">Create an assessment to see class progress.</p>:null}</section></main>;
}
