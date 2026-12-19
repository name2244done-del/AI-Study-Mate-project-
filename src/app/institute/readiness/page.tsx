import Link from "next/link";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { signOut } from "@/app/login/actions";

export const dynamic="force-dynamic";

type Check={label:string;detail:string;complete:boolean|null;href?:string};

export default async function InstituteReadinessPage() {
  const {supabase,membership}=await requireInstituteRole(["owner","admin"]);
  const instituteId=membership.institute_id;
  const [teachers,students,enrolments,assignments,materials,assessments]=await Promise.all([
    supabase.from("institute_members").select("id",{count:"exact",head:true}).eq("institute_id",instituteId).eq("role","teacher").eq("status","active"),
    supabase.from("institute_members").select("id",{count:"exact",head:true}).eq("institute_id",instituteId).eq("role","student").eq("status","active"),
    supabase.from("student_enrollments").select("id",{count:"exact",head:true}).eq("institute_id",instituteId).eq("status","active"),
    supabase.from("teacher_assignments").select("id",{count:"exact",head:true}).eq("institute_id",instituteId),
    supabase.from("learning_materials").select("id",{count:"exact",head:true}).eq("institute_id",instituteId).eq("status","published"),
    supabase.from("assessments").select("id",{count:"exact",head:true}).eq("institute_id",instituteId).eq("status","published")
  ]);
  const aiConfigured=Boolean(process.env.AI_GATEWAY_API_KEY&&process.env.AI_GATEWAY_MODEL);
  const countCheck=(result:{count:number|null;error:unknown},label:string,detail:string,href?:string):Check=>({
    label,detail,complete:result.error?null:(result.count??0)>0,href
  });
  const checks:Check[]=[
    {label:"Active teachers",detail:teachers.error?"Count could not be verified":String(teachers.count??0)+" active teacher(s)",complete:teachers.error?null:(teachers.count??0)>0,href:"/institute/teaching"},
    {label:"Active students",detail:students.error?"Count could not be verified":String(students.count??0)+" active student(s)",complete:students.error?null:(students.count??0)>0,href:"/institute/people"},
    {label:"Student enrolments",detail:enrolments.error?"Count could not be verified":String(enrolments.count??0)+" active enrolment(s)",complete:enrolments.error?null:(enrolments.count??0)>0,href:"/institute/enrolments"},
    countCheck(assignments,"Teacher assignments","At least one active teaching assignment is needed.","/institute/teaching"),
    countCheck(materials,"Published learning material","Students need at least one published resource."),
    countCheck(assessments,"Published assessment","Students need at least one published practice assessment."),
    {label:"AI provider configuration",detail:aiConfigured?"Server-side provider key and model are present":"Not configured. A model and expected usage cost must be approved first.",complete:aiConfigured},
    {label:"External email delivery",detail:"SMTP delivery must be configured and verified with a real invitation/recovery test.",complete:false},
    {label:"Institute pilot approval",detail:"Confirm the pilot contact, student notice, consent, support contact and data-retention plan before using real student accounts.",complete:false}
  ];
  const complete=checks.filter(x=>x.complete===true).length;
  const verified=checks.filter(x=>x.complete!==null).length;
  const ready=checks.every(x=>x.complete===true);
  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-7 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5"><div><Link href="/institute" className="text-sm font-medium text-violet-700">← Institute dashboard</Link><h1 className="mt-2 text-2xl font-semibold">Pilot readiness</h1><p className="mt-1 text-sm text-[var(--muted)]">{membership.institutes?.name??"Your institute"} · internal checklist</p></div><form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm">Sign out</button></form></header>
    <section className="mt-6 rounded-2xl border border-[var(--border)] bg-white p-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Readiness progress</p><p className="mt-2 text-3xl font-semibold tabular-nums">{complete} / {checks.length}</p><p className="mt-1 text-sm text-[var(--muted)]">{verified} checks could be verified from the current institute data.</p></div><p className="text-sm font-semibold">{ready?"Ready for a supervised pilot":"Pilot not ready yet"}</p></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-600" style={{width:(complete/checks.length*100)+"%"}}/></div></section>
    <section className="mt-6 rounded-2xl border border-[var(--border)] bg-white p-5"><h2 className="font-semibold">Readiness checklist</h2><div className="mt-4 divide-y divide-[var(--border)]">{checks.map((check,index)=><div key={check.label} className="flex flex-wrap items-start justify-between gap-3 py-4"><div className="flex min-w-0 gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">{index+1}</span><div><h3 className="text-sm font-semibold">{check.label}</h3><p className="mt-1 text-sm leading-5 text-[var(--muted)]">{check.detail}</p>{check.href?<Link href={check.href} className="mt-2 inline-block text-xs font-semibold text-violet-700">Open setup →</Link>:null}</div></div><span className="shrink-0 text-xs font-semibold">{check.complete===true?"Verified":check.complete===false?"Pending":"Not verified"}</span></div>)}</div></section>
    <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-semibold text-amber-950">Before using real student accounts</h2><p className="mt-2 text-sm leading-6 text-amber-900">Do not start a live pilot until email delivery, AI provider costs, student-facing privacy notices, consent, support ownership and retention/deletion procedures have been reviewed and approved. This checklist does not send invitations, change settings or deploy the site.</p></section>
  </main>;
}
