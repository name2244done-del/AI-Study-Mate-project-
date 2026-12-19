"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Assignment = { id:string; label:string };
type Question = { prompt:string; options:string[]; correctIndex:number; explanation:string; points:number };
const newQuestion=():Question=>({prompt:"",options:["","","",""],correctIndex:0,explanation:"",points:1});

export function AssessmentBuilder({assignments}:{assignments:Assignment[]}) {
  const [assignmentId,setAssignmentId]=useState(assignments[0]?.id??"");
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [language,setLanguage]=useState("en");
  const [maxAttempts,setMaxAttempts]=useState(1);
  const [questions,setQuestions]=useState<Question[]>([newQuestion()]);
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");

  function updateQuestion(index:number,patch:Partial<Question>) {
    setQuestions(old=>old.map((q,i)=>i===index?{...q,...patch}:q));
  }
  function updateOption(qIndex:number,oIndex:number,value:string) {
    setQuestions(old=>old.map((q,i)=>i===qIndex?{...q,options:q.options.map((o,j)=>j===oIndex?value:o)}:q));
  }
  async function createAssessment(event:React.FormEvent) {
    event.preventDefault(); if(busy)return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/assessments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({assignmentId,title,description,language,maxAttempts,questions})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error??"Assessment could not be created.");
      setNotice("Assessment published. It is now available to students in the assigned class.");
      setTitle("");setDescription("");setQuestions([newQuestion()]);router.refresh();
    } catch(e) {setError(e instanceof Error?e.message:"Assessment could not be created.");}
    finally {setBusy(false);}
  }

  return <form onSubmit={createAssessment} className="space-y-5 rounded-2xl border border-[var(--border)] bg-white p-5">
    <div><h2 className="font-semibold">Create a multiple-choice assessment</h2><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Questions are automatically graded. Correct answers stay hidden from students and are checked on the server.</p></div>
    <label className="block text-xs font-medium">Teaching assignment<select required value={assignmentId} onChange={e=>setAssignmentId(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="">Select assignment</option>{assignments.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
    <div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-medium">Assessment title<input required minLength={2} maxLength={180} value={title} onChange={e=>setTitle(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm"/></label><label className="block text-xs font-medium">Language<select value={language} onChange={e=>setLanguage(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm"><option value="en">English</option><option value="hi">Hindi</option><option value="or">Odia</option></select></label></div>
    <label className="block text-xs font-medium">Instructions (optional)<textarea rows={2} maxLength={1200} value={description} onChange={e=>setDescription(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm"/></label>
    <label className="block text-xs font-medium">Allowed attempts<select value={maxAttempts} onChange={e=>setMaxAttempts(Number(e.target.value))} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm">{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
    <div className="space-y-4">{questions.map((q,index)=><section key={index} className="rounded-xl border border-[var(--border)] p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Question {index+1}</h3>{questions.length>1?<button type="button" onClick={()=>setQuestions(old=>old.filter((_,i)=>i!==index))} className="text-xs text-rose-700">Remove</button>:null}</div><label className="mt-3 block text-xs font-medium">Question<input required maxLength={4000} value={q.prompt} onChange={e=>updateQuestion(index,{prompt:e.target.value})} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm"/></label><div className="mt-3 grid gap-2 sm:grid-cols-2">{q.options.map((option,oIndex)=><label key={oIndex} className="block text-xs font-medium">Option {oIndex+1}<input required maxLength={1000} value={option} onChange={e=>updateOption(index,oIndex,e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm"/></label>)}</div><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="block text-xs font-medium">Correct option<select value={q.correctIndex} onChange={e=>updateQuestion(index,{correctIndex:Number(e.target.value)})} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-sm">{q.options.map((_,i)=><option key={i} value={i}>Option {i+1}</option>)}</select></label><label className="block text-xs font-medium">Points<input type="number" min={1} max={100} value={q.points} onChange={e=>updateQuestion(index,{points:Number(e.target.value)})} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm"/></label></div><label className="mt-3 block text-xs font-medium">Explanation shown after submission (optional)<textarea rows={2} maxLength={4000} value={q.explanation} onChange={e=>updateQuestion(index,{explanation:e.target.value})} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm"/></label></section>)}</div>
    <button type="button" disabled={questions.length>=100} onClick={()=>setQuestions(old=>[...old,newQuestion()])} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-semibold disabled:opacity-40">＋ Add question</button>
    {notice?<p role="status" className="text-sm text-emerald-700">{notice}</p>:null}{error?<p role="alert" className="text-sm text-rose-700">{error}</p>:null}
    <button disabled={busy||!assignments.length} className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">{busy?"Publishing…":"Publish assessment"}</button>
  </form>;
}
