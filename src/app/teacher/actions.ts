"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const get = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max);

export async function saveLearningMaterial(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  const id = get(fd, "id", 36);
  const assignmentId = get(fd, "assignment_id", 36);
  const title = get(fd, "title", 180);
  const summary = get(fd, "summary", 600);
  const content = get(fd, "content", 50000);
  if (!UUID.test(assignmentId) || (id && !UUID.test(id)) || title.length < 2 || !content.trim()) redirect("/teacher?error=invalid");
  const { data: assignment } = await supabase.from("teacher_assignments").select("id").eq("id", assignmentId).eq("institute_id", membership.institute_id).eq("teacher_user_id", userId).maybeSingle();
  if (!assignment) redirect("/teacher?error=scope");
  const payload = { institute_id: membership.institute_id, assignment_id: assignmentId, created_by: userId, title, summary: summary || null, content, status: "draft" as const, updated_at: new Date().toISOString() };
  const write = id
    ? await supabase.from("learning_materials").update({ title, summary: summary || null, content, version: undefined, updated_at: payload.updated_at }).eq("id", id).eq("institute_id", membership.institute_id).eq("created_by", userId).eq("assignment_id", assignmentId).select("id").maybeSingle()
    : await supabase.from("learning_materials").insert(payload).select("id").single();
  if (write.error || !write.data) redirect("/teacher?error=save");
  const admin = createAdminClient();
  await admin.from("audit_logs").insert({ institute_id: membership.institute_id, actor_user_id: userId, action: id ? "learning_material.updated" : "learning_material.created", target_type: "learning_material", target_id: write.data.id });
  revalidatePath("/teacher");
  redirect("/teacher?saved=1");
}

export async function publishLearningMaterial(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  const id = get(fd, "id", 36);
  if (!UUID.test(id)) redirect("/teacher?error=invalid");
  const { error } = await supabase.from("learning_materials").update({ status: "published", published_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id).eq("institute_id", membership.institute_id).eq("created_by", userId);
  if (error) redirect("/teacher?error=publish");
  const admin = createAdminClient();
  await admin.from("audit_logs").insert({ institute_id: membership.institute_id, actor_user_id: userId, action: "learning_material.published", target_type: "learning_material", target_id: id });
  revalidatePath("/teacher");
  revalidatePath("/student");
  redirect("/teacher?published=1");
}

export async function archiveLearningMaterial(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  const id = get(fd, "id", 36);
  if (!UUID.test(id)) redirect("/teacher?error=invalid");
  const { error } = await supabase.from("learning_materials").update({ status: "archived", published_at: null, updated_at: new Date().toISOString() }).eq("id", id).eq("institute_id", membership.institute_id).eq("created_by", userId);
  if (error) redirect("/teacher?error=archive");
  const admin = createAdminClient();
  await admin.from("audit_logs").insert({ institute_id: membership.institute_id, actor_user_id: userId, action: "learning_material.archived", target_type: "learning_material", target_id: id });
  revalidatePath("/teacher");
  revalidatePath("/student");
  redirect("/teacher?archived=1");
}
