"use client";

import { useState } from "react";

type Option={id:string;option_text:string};
type Question={id:string;position:number;prompt:string;points:number;options:Option[]};
type Feedback={questionId:string;awardedPoints:number;explanation:string|null};

export function AssessmentTake({assessment,questions,attemptsUsed}:{assessment:{id:string;title:string;description:string|null;max_attempts:number;language:string};questions:Question[];attemptsUsed:number}) {
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [result,setResult]=useState<{score:number;maxScore:number;attemptNumber:number;feedback:Feedback[]}|null>(null);
  const [completedCount,setCompletedCount]=useState(attemptsUsed);
  const exhausted=completedCount>=assessment.max_attempts;
  async function submit() {
    if(busy||exhausted)return;
    if(Object.keys(answers).length!==questions.length){setError("Please answer every question before submitting.");return;}
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/assessments/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({assessmentId:assessment.id,answers:Object.entries(answers).map(([questionId,optionId])=>({questionId,optionId}))})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Submission failed.");
      setResult(data);setCompletedCount(old=>old+1);setAnswers({});
    } catch(e) {setError(e instanceof Error?e.message:"Submission failed.");}
    finally {setBusy(false);}
  }
  return <article className="rounded-2xl border border-[var(--border)] bg-white p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{assessment.title}</h2>{assessment.description?<p className="mt-1 text-sm text-[var(--muted)]">{assessment.description}</p>:null}</div><span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">{completedCount}/{assessment.max_attempts} attempts</span></div>
    {result?<div className="mt-4 rounded-xl bg-emerald-50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Attempt {result.attemptNumber} submitted</p><p className="mt-1 text-2xl font-semibold text-emerald-900">{result.score} / {result.maxScore}</p><div className="mt-4 space-y-2">{result.feedback.map(f=><div key={f.questionId} className="rounded-lg bg-white/70 p-3 text-sm"><p className="font-medium">Points awarded: {f.awardedPoints}</p>{f.explanation?<p className="mt-1 text-[var(--muted)]">{f.explanation}</p>:null}</div>)}</div>{!exhausted?<button onClick={()=>{setResult(null);setAnswers({});}} className="mt-3 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">Try another attempt</button>:null}</div>:<><div className="mt-4 space-y-4">{questions.map((q,index)=><fieldset key={q.id} disabled={exhausted||busy} className="rounded-xl border border-[var(--border)] p-4"><legend className="px-1 text-sm font-semibold">{index+1}. {q.prompt} <span className="text-xs font-normal text-[var(--muted)]">({q.points} pt)</span></legend><div className="mt-2 space-y-2">{q.options.map(o=><label key={o.id} className="flex cursor-pointer items-start gap-2 rounded-lg border border-transparent px-2 py-2 text-sm hover:bg-slate-50"><input type="radio" name={q.id} value={o.id} checked={answers[q.id]===o.id} onChange={()=>setAnswers(old=>({...old,[q.id]:o.id}))} className="mt-1"/><span>{o.option_text}</span></label>)}</div></fieldset>)}</div><button disabled={busy||exhausted||questions.length===0} onClick={submit} className="mt-4 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">{busy?"Submitting…":"Submit answers"}</button>{exhausted?<p className="mt-3 text-sm text-[var(--muted)]">You have used all allowed attempts for this assessment.</p>:null}</>}
    {error?<p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>:null}
  </article>;
}
