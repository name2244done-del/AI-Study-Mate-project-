"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const field = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

export async function assignTeacher(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["owner", "admin"]);
  const instituteId = membership.institute_id;
  const teacher = field(fd, "teacher_user_id");
  const classId = field(fd, "class_id");
  const batchId = field(fd, "batch_id");
  const subjectId = field(fd, "subject_id");
  if (!UUID.test(teacher) || !UUID.test(classId) || (batchId && !UUID.test(batchId)) || (subjectId && !UUID.test(subjectId))) redirect("/institute/teaching?error=invalid");
  const [{ data: member }, { data: klass }] = await Promise.all([
    supabase.from("institute_members").select("user_id,role,status").eq("institute_id", instituteId).eq("user_id", teacher).maybeSingle(),
    supabase.from("classes").select("id").eq("institute_id", instituteId).eq("id", classId).maybeSingle()
  ]);
  if (!member || member.role !== "teacher" || member.status !== "active" || !klass) redirect("/institute/teaching?error=scope");
  if (batchId) {
    const { data } = await supabase.from("batches").select("id").eq("institute_id", instituteId).eq("class_id", classId).eq("id", batchId).maybeSingle();
    if (!data) redirect("/institute/teaching?error=scope");
  }
  if (subjectId) {
    const { data } = await supabase.from("subjects").select("id").eq("institute_id", instituteId).eq("id", subjectId).maybeSingle();
    if (!data) redirect("/institute/teaching?error=scope");
  }
  const { error } = await supabase.from("teacher_assignments").insert({
    institute_id: instituteId, teacher_user_id: teacher, class_id: classId,
    batch_id: batchId || null, subject_id: subjectId || null, created_by: userId
  });
  if (error) redirect("/institute/teaching?error=save");
  const { error: auditError } = await supabase.from("audit_logs").insert({
    institute_id: instituteId, actor_user_id: userId, action: "teacher.assignment_created",
    target_type: "teacher_assignment", target_id: teacher,
    metadata: { class_id: classId, batch_id: batchId || null, subject_id: subjectId || null }
  });
  if (auditError) redirect("/institute/teaching?error=audit");
  revalidatePath("/institute/teaching");
  revalidatePath("/teacher");
  redirect("/institute/teaching?created=1");
}

export async function removeTeacherAssignment(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["owner", "admin"]);
  const id = field(fd, "id");
  if (!UUID.test(id)) redirect("/institute/teaching?error=invalid");
  const { data, error } = await supabase.from("teacher_assignments").select("id").eq("id", id).eq("institute_id", membership.institute_id).maybeSingle();
  if (error || !data) redirect("/institute/teaching?error=scope");
  const { count, error: countError } = await supabase.from("learning_materials").select("id", { count: "exact", head: true }).eq("assignment_id", id).eq("institute_id", membership.institute_id);
  if (countError || (count ?? 0) > 0) redirect("/institute/teaching?error=used");
  const { error: removeError } = await supabase.from("teacher_assignments").delete().eq("id", id).eq("institute_id", membership.institute_id);
  if (removeError) redirect("/institute/teaching?error=save");
  const { error: auditError } = await supabase.from("audit_logs").insert({
    institute_id: membership.institute_id, actor_user_id: userId,
    action: "teacher.assignment_removed", target_type: "teacher_assignment", target_id: id
  });
  if (auditError) redirect("/institute/teaching?error=audit");
  revalidatePath("/institute/teaching");
  revalidatePath("/teacher");
  redirect("/institute/teaching?changed=1");
}
