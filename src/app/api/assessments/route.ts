import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

export const dynamic = "force-dynamic";

type QuestionInput = { prompt?: unknown; explanation?: unknown; points?: unknown; options?: unknown; correctIndex?: unknown };

export async function POST(request: NextRequest) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  let body: { assignmentId?: unknown; title?: unknown; description?: unknown; language?: unknown; maxAttempts?: unknown; questions?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error:"Invalid request." }, { status:400 }); }
  const assignmentId = typeof body.assignmentId === "string" ? body.assignmentId : "";
  const title = typeof body.title === "string" ? body.title.trim().slice(0,180) : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0,1200) : "";
  const language = ["en","hi","or"].includes(String(body.language)) ? String(body.language) : "en";
  const maxAttempts = Number(body.maxAttempts ?? 1);
  const rawQuestions = Array.isArray(body.questions) ? body.questions as QuestionInput[] : [];
  if (!assignmentId || title.length < 2 || !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5 || rawQuestions.length < 1 || rawQuestions.length > 100) {
    return NextResponse.json({ error:"Add a title, select an assignment and include 1–100 questions." }, { status:400 });
  }
  const questions = rawQuestions.map((q) => {
    const prompt = typeof q.prompt === "string" ? q.prompt.trim().slice(0,4000) : "";
    const explanation = typeof q.explanation === "string" ? q.explanation.trim().slice(0,4000) : "";
    const points = Number(q.points ?? 1);
    const options = Array.isArray(q.options) ? q.options.slice(0,6).map((x)=>typeof x==="string"?x.trim().slice(0,1000):"") : [];
    const correctIndex = Number(q.correctIndex);
    return { prompt, explanation, points, options, correctIndex };
  });
  if (questions.some(q=>!q.prompt || !Number.isInteger(q.points) || q.points<1 || q.points>100 || q.options.length<2 || q.options.some(option=>!option) || !Number.isInteger(q.correctIndex) || q.correctIndex<0 || q.correctIndex>=q.options.length)) {
    return NextResponse.json({ error:"Each question needs a prompt, 2–6 options, one correct option and a valid point value." }, { status:400 });
  }
  const { data: assignment } = await supabase.from("teacher_assignments").select("id")
    .eq("id",assignmentId).eq("institute_id",membership.institute_id).eq("teacher_user_id",userId).maybeSingle();
  if (!assignment) return NextResponse.json({ error:"That teaching assignment is not available to your account." }, { status:403 });

  const { data: assessment, error: assessmentError } = await supabase.from("assessments").insert({
    institute_id:membership.institute_id,assignment_id:assignmentId,created_by:userId,
    title,description:description||null,language,max_attempts:maxAttempts,status:"draft"
  }).select("id").single();
  if (assessmentError || !assessment) return NextResponse.json({ error:"Could not create the assessment." }, { status:400 });

  for (let index=0; index<questions.length; index++) {
    const q=questions[index];
    const { data: question, error: questionError } = await supabase.from("assessment_questions").insert({
      assessment_id:assessment.id,institute_id:membership.institute_id,position:index+1,
      prompt:q.prompt,points:q.points
    }).select("id").single();
    if (questionError || !question) {
      await supabase.from("assessments").delete().eq("id",assessment.id).eq("created_by",userId);
      return NextResponse.json({ error:"Could not save a question. No partial assessment was published." }, { status:400 });
    }
    if (q.explanation) {
      const { error: explanationError } = await supabase.from("assessment_question_explanations").insert({
        question_id:question.id,assessment_id:assessment.id,institute_id:membership.institute_id,explanation:q.explanation
      });
      if (explanationError) {
        await supabase.from("assessments").delete().eq("id",assessment.id).eq("created_by",userId);
        return NextResponse.json({ error:"Could not save the post-submission explanation." }, { status:400 });
      }
    }
    const optionRows=q.options.map((option,optionIndex)=>({
      question_id:question.id,assessment_id:assessment.id,institute_id:membership.institute_id,
      position:optionIndex+1,option_text:option
    }));
    const { data: options, error: optionError } = await supabase.from("assessment_options").insert(optionRows).select("id,position");
    if (optionError || !options || options.length!==q.options.length) {
      await supabase.from("assessments").delete().eq("id",assessment.id).eq("created_by",userId);
      return NextResponse.json({ error:"Could not save question options. No partial assessment was published." }, { status:400 });
    }
    const correctOption=options.find(o=>o.position===q.correctIndex+1);
    if (!correctOption) {
      await supabase.from("assessments").delete().eq("id",assessment.id).eq("created_by",userId);
      return NextResponse.json({ error:"Correct option could not be stored." }, { status:400 });
    }
    const { error: keyError } = await supabase.from("assessment_answer_keys").insert({
      question_id:question.id,assessment_id:assessment.id,institute_id:membership.institute_id,
      correct_option_id:correctOption.id
    });
    if (keyError) {
      await supabase.from("assessments").delete().eq("id",assessment.id).eq("created_by",userId);
      return NextResponse.json({ error:"Could not save the answer key." }, { status:400 });
    }
  }
  const { error: publishError } = await supabase.from("assessments").update({
    status:"published",published_at:new Date().toISOString(),updated_at:new Date().toISOString()
  }).eq("id",assessment.id).eq("institute_id",membership.institute_id).eq("created_by",userId);
  if (publishError) {
    await supabase.from("assessments").delete().eq("id",assessment.id).eq("created_by",userId);
    return NextResponse.json({ error:"The assessment did not pass the publish checks." }, { status:400 });
  }
  revalidatePath("/teacher/assessments");
  revalidatePath("/student/assessments");
  revalidatePath("/student/progress");
  return NextResponse.json({ id:assessment.id,title,status:"published" });
}
