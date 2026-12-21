"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function enrolStudent(formData: FormData) {
  const studentUserId = String(formData.get("student_user_id") ?? "");
  const academicYearId = String(formData.get("academic_year_id") ?? "");
  const classId = String(formData.get("class_id") ?? "");
  const batchId = String(formData.get("batch_id") ?? "") || null;
  if (!UUID.test(studentUserId) || !UUID.test(academicYearId) || !UUID.test(classId) ||
      (batchId && !UUID.test(batchId))) redirect("/institute/enrolments?error=invalid");

  const { supabase, userId, membership } = await requireInstituteRole(["owner", "admin"]);
  const instituteId = membership.institute_id;

  const [{ data: student }, { data: year }, { data: klass }] = await Promise.all([
    supabase.from("institute_members").select("user_id,role,status").eq("institute_id", instituteId).eq("user_id", studentUserId).maybeSingle(),
    supabase.from("academic_years").select("id").eq("institute_id", instituteId).eq("id", academicYearId).maybeSingle(),
    supabase.from("classes").select("id,academic_year_id").eq("institute_id", instituteId).eq("id", classId).maybeSingle()
  ]);
  if (!student || student.role !== "student" || student.status !== "active" || !year || !klass || klass.academic_year_id !== academicYearId) {
    redirect("/institute/enrolments?error=scope");
  }

  if (batchId) {
    const { data: batch } = await supabase.from("batches").select("id")
      .eq("institute_id", instituteId).eq("class_id", classId).eq("id", batchId).maybeSingle();
    if (!batch) redirect("/institute/enrolments?error=scope");
  }

  const admin = createAdminClient();
  const { data: existing, error: existingError } = await admin.from("student_enrollments")
    .select("id,status,batch_id,enrolled_at").eq("institute_id", instituteId).eq("student_user_id", studentUserId)
    .eq("academic_year_id", academicYearId).eq("class_id", classId).maybeSingle();
  if (existingError) redirect("/institute/enrolments?error=save");
  if (existing?.status === "active") redirect("/institute/enrolments?error=duplicate");

  const write = existing
    ? await admin.from("student_enrollments").update({ batch_id: batchId, status: "active", enrolled_at: new Date().toISOString() }).eq("id", existing.id).eq("institute_id", instituteId)
    : await admin.from("student_enrollments").insert({
        institute_id: instituteId, student_user_id: studentUserId,
        academic_year_id: academicYearId, class_id: classId, batch_id: batchId, status: "active"
      });
  if (write.error) {
    redirect(write.error.code === "23505" ? "/institute/enrolments?error=duplicate" : "/institute/enrolments?error=save");
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    institute_id: instituteId, actor_user_id: userId, action: "student.enrolled",
    target_type: "student_enrollment", target_id: studentUserId,
    metadata: { academic_year_id: academicYearId, class_id: classId, batch_id: batchId }
  });
  if (auditError) {
    if (existing) {
      await admin.from("student_enrollments").update({ status: existing.status, batch_id: existing.batch_id, enrolled_at: existing.enrolled_at }).eq("id", existing.id).eq("institute_id", instituteId);
    } else {
      await admin.from("student_enrollments").update({ status: "withdrawn" }).eq("institute_id", instituteId).eq("student_user_id", studentUserId).eq("academic_year_id", academicYearId).eq("class_id", classId);
    }
    redirect("/institute/enrolments?error=audit");
  }

  revalidatePath("/institute");
  revalidatePath("/institute/enrolments");
  redirect("/institute/enrolments?created=1");
}
