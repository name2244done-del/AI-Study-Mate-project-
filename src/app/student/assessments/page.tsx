import Link from "next/link";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { AssessmentTake } from "./assessment-take";
import { signOut } from "@/app/login/actions";

export const dynamic="force-dynamic";

export default async function StudentAssessmentsPage() {
  const {supabase,userId,membership}=await requireInstituteRole(["student"]);
  const {data:assessments}=await supabase.from("assessments").select("id,title,description,language,max_attempts,assignment_id,published_at")
    .eq("institute_id",membership.institute_id).eq("status","published").order("published_at",{ascending:false});
  const rows=assessments??[];
  const ids=rows.map(x=>x.id);
  const {data:questions}=ids.length?await supabase.from("assessment_questions").select("id,assessment_id,position,prompt,points").in("assessment_id",ids).order("position"): {data:[] as {id:string;assessment_id:string;position:number;prompt:string;points:number}[]};
  const qids=(questions??[]).map(x=>x.id);
  const {data:options}=qids.length?await supabase.from("assessment_options").select("id,question_id,option_text,position").in("question_id",qids).order("position"):{data:[] as {id:string;question_id:string;option_text:string;position:number}[]};
  const {data:attempts}=ids.length?await supabase.from("assessment_attempts").select("assessment_id,attempt_number,score,max_score,submitted_at").eq("institute_id",membership.institute_id).eq("student_user_id",userId).in("assessment_id",ids).order("submitted_at",{ascending:false}):{data:[] as {assessment_id:string;attempt_number:number;score:number;max_score:number;submitted_at:string}[]};
  const questionsByAssessment=new Map<string,typeof questions>();
  for(const q of questions??[])questionsByAssessment.set(q.assessment_id,[...(questionsByAssessment.get(q.assessment_id)??[]),q]);
  const optionsByQuestion=new Map<string,typeof options>();
  for(const o of options??[])optionsByQuestion.set(o.question_id,[...(optionsByQuestion.get(o.question_id)??[]),o]);
  const attemptsByAssessment=new Map<string,typeof attempts>();
  for(const a of attempts??[])attemptsByAssessment.set(a.assessment_id,[...(attemptsByAssessment.get(a.assessment_id)??[]),a]);
  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-7 sm:px-8"><header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5"><div><Link href="/student" className="text-sm font-medium text-violet-700">← Student workspace</Link><h1 className="mt-2 text-2xl font-semibold">Practice & assessments</h1><p className="mt-1 text-sm text-[var(--muted)]">{membership.institutes?.name??"Your institute"}</p></div><form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm">Sign out</button></form></header><div className="mt-6 space-y-4">{rows.map(a=>{const aAttempts=attemptsByAssessment.get(a.id)??[];const qs=(questionsByAssessment.get(a.id)??[]).map(q=>({...q,options:(optionsByQuestion.get(q.id)??[]).map(o=>({id:o.id,option_text:o.option_text}))}));return <AssessmentTake key={a.id} assessment={a} questions={qs} attemptsUsed={aAttempts.length}/>})}{!rows.length?<div className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center"><h2 className="font-semibold">No assessments published yet</h2><p className="mt-2 text-sm text-[var(--muted)]">Your teacher’s quizzes will appear here when they are ready.</p></div>:null}</div></main>;
}
