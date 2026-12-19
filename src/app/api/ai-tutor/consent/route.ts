import { NextResponse } from "next/server";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

export const dynamic = "force-dynamic";

export async function POST() {
  const { supabase, userId, membership } = await requireInstituteRole(["student"]);
  const { data: enrollment } = await supabase.from("student_enrollments").select("id")
    .eq("institute_id", membership.institute_id).eq("student_user_id", userId).eq("status", "active").limit(1).maybeSingle();
  if (!enrollment) return NextResponse.json({ error:"ACTIVE_ENROLLMENT_REQUIRED" }, { status:403 });
  const { error } = await supabase.from("consent_records").insert({
    institute_id: membership.institute_id, user_id: userId,
    consent_type: "ai_tutoring", policy_version: "2026-12-19-v1", status: "granted"
  });
  if (error) return NextResponse.json({ error:"CONSENT_SAVE_FAILED" }, { status:400 });
  return NextResponse.json({ ok:true });
}
