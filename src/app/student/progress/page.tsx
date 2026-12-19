import Link from "next/link";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { signOut } from "@/app/login/actions";

export const dynamic="force-dynamic";

export default async function StudentProgressPage() {
  const {supabase,userId,membership}=await requireInstituteRole(["student"]);
  const {data:attempts}=await supabase.from("assessment_attempts").select("id,assessment_id,attempt_number,score,max_score,submitted_at")
    .eq("institute_id",membership.institute_id).eq("student_user_id",userId).order("submitted_at",{ascending:false}).limit(100);
  const rows=attempts??[];
  const ids=[...new Set(rows.map(x=>x.assessment_id))];
  const {data:assessments}=ids.length?await supabase.from("assessments").select("id,title").in("id",ids):{data:[] as {id:string;title:string}[]};
  const names=new Map((assessments??[]).map(x=>[x.id,x.title]));
  const total=rows.length;
  const score=rows.reduce((sum,x)=>sum+x.score,0);
  const possible=rows.reduce((sum,x)=>sum+x.max_score,0);
  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-7 sm:px-8"><header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5"><div><Link href="/student" className="text-sm font-medium text-violet-700">← Student workspace</Link><h1 className="mt-2 text-2xl font-semibold">My learning progress</h1><p className="mt-1 text-sm text-[var(--muted)]">{membership.institutes?.name??"Your institute"}</p></div><form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm">Sign out</button></form></header><section className="mt-6 grid gap-3 sm:grid-cols-3"><article className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-xs text-[var(--muted)]">Submitted attempts</p><p className="mt-2 text-2xl font-semibold">{total}</p></article><article className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-xs text-[var(--muted)]">Points earned</p><p className="mt-2 text-2xl font-semibold">{score}</p></article><article className="rounded-2xl border border-[var(--border)] bg-white p-5"><p className="text-xs text-[var(--muted)]">Points available</p><p className="mt-2 text-2xl font-semibold">{possible}</p></article></section><section className="mt-6 rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="font-semibold">Assessment history</h2><div className="mt-4 divide-y divide-[var(--border)]">{rows.map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm font-medium">{names.get(a.assessment_id)??"Assessment"}</p><p className="mt-1 text-xs text-[var(--muted)]">Attempt {a.attempt_number} · {new Date(a.submitted_at).toLocaleString()}</p></div><p className="text-sm font-semibold">{a.score} / {a.max_score}</p></div>)}{!rows.length?<p className="py-5 text-sm text-[var(--muted)]">Your completed assessment results will appear here.</p>:null}</div></section></main>;
}
