import { NextRequest, NextResponse } from "next/server";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const { supabase, userId, membership } = await requireInstituteRole(["student"]);
  let body: { assessmentId?: unknown; answers?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error:"Invalid request." }, { status:400 }); }
  const assessmentId = typeof body.assessmentId==="string" ? body.assessmentId : "";
  const answers = Array.isArray(body.answers) ? body.answers : null;
  if (!assessmentId || !answers || answers.length>100) return NextResponse.json({ error:"Submit a valid assessment response." }, { status:400 });
  const safeAnswers = answers.map((item)=>{
    if (!item || typeof item!=="object") return null;
    const row=item as {questionId?:unknown;optionId?:unknown};
    return typeof row.questionId==="string" && typeof row.optionId==="string"
      ? {question_id:row.questionId,selected_option_id:row.optionId} : null;
  });
  if (safeAnswers.some(x=>!x)) return NextResponse.json({ error:"One or more answers are invalid." }, { status:400 });
  const { data, error } = await supabase.rpc("submit_assessment_attempt",{
    _assessment_id:assessmentId,_answers:safeAnswers
  });
  if (error || !data) return NextResponse.json({ error:"Your assessment could not be submitted. Please try again." }, { status:400 });
  const result=data as {error?:string;attemptId?:string;attemptNumber?:number;score?:number;maxScore?:number};
  if (result.error==="ATTEMPTS_EXHAUSTED") return NextResponse.json({ error:"You have used all allowed attempts for this assessment." }, { status:409 });
  if (result.error==="ASSESSMENT_UNAVAILABLE") return NextResponse.json({ error:"This assessment is not available for your current enrolment." }, { status:403 });
  if (result.error) return NextResponse.json({ error:"The submitted answers could not be accepted." }, { status:400 });
  if (!result.attemptId) return NextResponse.json({ error:"The assessment result could not be loaded." }, { status:500 });

  const { data: responses } = await supabase.from("assessment_responses").select("question_id,awarded_points")
    .eq("attempt_id",result.attemptId).eq("institute_id",membership.institute_id).eq("student_user_id",userId);
  const questionIds=(responses??[]).map(x=>x.question_id);
  const { data: explanations } = questionIds.length
    ? await supabase.from("assessment_question_explanations").select("question_id,explanation")
      .eq("institute_id",membership.institute_id).in("question_id",questionIds)
    : {data:[] as {question_id:string;explanation:string}[]};
  const explanationMap=new Map((explanations??[]).map(q=>[q.question_id,q.explanation]));
  const feedback=(responses??[]).map(r=>({questionId:r.question_id,awardedPoints:r.awarded_points,explanation:explanationMap.get(r.question_id)??null}));
  return NextResponse.json({
    attemptId:result.attemptId,attemptNumber:result.attemptNumber,
    score:result.score,maxScore:result.maxScore,feedback
  },{headers:{"Cache-Control":"private, no-store"}});
}
