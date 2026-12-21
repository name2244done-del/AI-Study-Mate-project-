import { NextResponse } from "next/server";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

export const dynamic = "force-dynamic";

export async function POST() {
  const { supabase, userId, membership } = await requireInstituteRole(["student"]);
  const { data: enrollment } = await supabase.from("student_enrollments")
    .select("id").eq("institute_id", membership.institute_id)
    .eq("student_user_id", userId).eq("status", "active").limit(1).maybeSingle();
  if (!enrollment) return NextResponse.json({ error: "An active student enrollment is required." }, { status: 403 });

  const { error } = await supabase.from("consent_records").insert({
    institute_id: membership.institute_id,
    user_id: userId,
    consent_type: "ai_tutoring",
    policy_version: "ai-tutor-v1",
    status: "granted"
  });
  if (error) return NextResponse.json({ error: "Consent could not be saved. Please try again." }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const { supabase, userId, membership } = await requireInstituteRole(["student"]);
  const { data: enrollment } = await supabase.from("student_enrollments")
    .select("id").eq("institute_id", membership.institute_id)
    .eq("student_user_id", userId).eq("status", "active").limit(1).maybeSingle();
  if (!enrollment) return NextResponse.json({ error: "An active student enrollment is required." }, { status: 403 });

  const { error } = await supabase.from("consent_records").insert({
    institute_id: membership.institute_id,
    user_id: userId,
    consent_type: "ai_tutoring",
    policy_version: "ai-tutor-v1",
    status: "withdrawn",
    withdrawn_at: new Date().toISOString()
  });
  if (error) return NextResponse.json({ error: "Consent could not be withdrawn. Please try again." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
