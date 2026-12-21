"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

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
  const updatedAt = new Date().toISOString();
  let write;
  if (id) {
    const { data: current, error: currentError } = await supabase.from("learning_materials")
      .select("id,version").eq("id", id).eq("institute_id", membership.institute_id)
      .eq("created_by", userId).eq("assignment_id", assignmentId).maybeSingle();
    if (currentError || !current) redirect("/teacher?error=scope");
    write = await supabase.from("learning_materials").update({
      title, summary: summary || null, content, version: current.version + 1,
      status: "draft", published_at: null, updated_at: updatedAt
    }).eq("id", id).eq("institute_id", membership.institute_id)
      .eq("created_by", userId).eq("version", current.version).select("id").maybeSingle();
  } else {
    write = await supabase.from("learning_materials").insert({
      institute_id: membership.institute_id, assignment_id: assignmentId,
      created_by: userId, title, summary: summary || null, content, status: "draft"
    }).select("id").single();
  }
  if (write.error || !write.data) redirect("/teacher?error=save");
  const { error: auditError } = await supabase.from("audit_logs").insert({
    institute_id: membership.institute_id, actor_user_id: userId,
    action: id ? "learning_material.updated" : "learning_material.created",
    target_type: "learning_material", target_id: write.data.id
  });
  if (auditError) redirect("/teacher?error=audit");
  revalidatePath("/teacher");
  redirect("/teacher?saved=1");
}

export async function publishLearningMaterial(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  const id = get(fd, "id", 36);
  if (!UUID.test(id)) redirect("/teacher?error=invalid");
  const { error } = await supabase.from("learning_materials").update({
    status: "published", published_at: new Date().toISOString(), updated_at: new Date().toISOString()
  }).eq("id", id).eq("institute_id", membership.institute_id).eq("created_by", userId);
  if (error) redirect("/teacher?error=publish");
  const { error: auditError } = await supabase.from("audit_logs").insert({
    institute_id: membership.institute_id, actor_user_id: userId,
    action: "learning_material.published", target_type: "learning_material", target_id: id
  });
  if (auditError) redirect("/teacher?error=audit");
  revalidatePath("/teacher");
  revalidatePath("/student");
  redirect("/teacher?published=1");
}

export async function archiveLearningMaterial(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  const id = get(fd, "id", 36);
  if (!UUID.test(id)) redirect("/teacher?error=invalid");
  const { error } = await supabase.from("learning_materials").update({
    status: "archived", published_at: null, updated_at: new Date().toISOString()
  }).eq("id", id).eq("institute_id", membership.institute_id).eq("created_by", userId);
  if (error) redirect("/teacher?error=archive");
  const { error: auditError } = await supabase.from("audit_logs").insert({
    institute_id: membership.institute_id, actor_user_id: userId,
    action: "learning_material.archived", target_type: "learning_material", target_id: id
  });
  if (auditError) redirect("/teacher?error=audit");
  revalidatePath("/teacher");
  revalidatePath("/student");
  redirect("/teacher?archived=1");
}

export async function uploadLearningResource(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  const materialId = get(fd, "material_id", 36);
  const file = fd.get("resource");
  if (!UUID.test(materialId) || !(file instanceof File) || file.size < 1 || file.size > 10 * 1024 * 1024) redirect("/teacher?error=file");
  const allowed = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"]);
  if (!allowed.has(file.type)) redirect("/teacher?error=filetype");
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const starts = (...bytes: number[]) => bytes.every((value, index) => header[index] === value);
  const isPdf = file.type === "application/pdf" && new TextDecoder().decode(header.slice(0, 5)) === "%PDF-";
  const isPng = file.type === "image/png" && starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  const isJpeg = file.type === "image/jpeg" && starts(0xff, 0xd8, 0xff);
  const isWebp = file.type === "image/webp" && new TextDecoder().decode(header.slice(0, 4)) === "RIFF" && new TextDecoder().decode(header.slice(8, 12)) === "WEBP";
  const isText = file.type === "text/plain" && !header.includes(0);
  if (!(isPdf || isPng || isJpeg || isWebp || isText)) redirect("/teacher?error=filetype");
  const { data: material } = await supabase.from("learning_materials")
    .select("id,assignment_id,resource_path,version").eq("id", materialId)
    .eq("institute_id", membership.institute_id).eq("created_by", userId).maybeSingle();
  if (!material) redirect("/teacher?error=scope");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "resource";
  const path = `${membership.institute_id}/${userId}/${material.assignment_id}/${crypto.randomUUID()}-${safeName}`;
  const { error: uploadError } = await supabase.storage.from("learning-resources").upload(path, file, {
    contentType: file.type, upsert: false
  });
  if (uploadError) redirect("/teacher?error=upload");
  const { error: updateError } = await supabase.from("learning_materials").update({
    resource_path: path, resource_filename: safeName,
    resource_mime_type: file.type, resource_size: file.size,
    updated_at: new Date().toISOString(), version: material.version + 1
  }).eq("id", materialId).eq("institute_id", membership.institute_id).eq("created_by", userId);
  if (updateError) {
    await supabase.storage.from("learning-resources").remove([path]);
    redirect("/teacher?error=upload");
  }
  if (material.resource_path) await supabase.storage.from("learning-resources").remove([material.resource_path]);
  const { error: auditError } = await supabase.from("audit_logs").insert({
    institute_id: membership.institute_id, actor_user_id: userId,
    action: "learning_resource.uploaded", target_type: "learning_material", target_id: materialId,
    metadata: { mime_type: file.type, size_bytes: file.size }
  });
  if (auditError) redirect("/teacher?error=audit");
  revalidatePath("/teacher");
  revalidatePath("/student");
  redirect("/teacher?uploaded=1");
}

export async function removeLearningResource(fd: FormData) {
  const { supabase, userId, membership } = await requireInstituteRole(["teacher"]);
  const materialId = get(fd, "material_id", 36);
  if (!UUID.test(materialId)) redirect("/teacher?error=invalid");
  const { data: material } = await supabase.from("learning_materials")
    .select("id,resource_path,version").eq("id", materialId)
    .eq("institute_id", membership.institute_id).eq("created_by", userId).maybeSingle();
  if (!material) redirect("/teacher?error=scope");
  if (material.resource_path) {
    const { error } = await supabase.storage.from("learning-resources").remove([material.resource_path]);
    if (error) redirect("/teacher?error=upload");
  }
  const { error: updateError } = await supabase.from("learning_materials").update({
    resource_path: null, resource_filename: null, resource_mime_type: null, resource_size: null,
    updated_at: new Date().toISOString()
  }).eq("id", materialId).eq("institute_id", membership.institute_id).eq("created_by", userId);
  if (updateError) redirect("/teacher?error=upload");
  await supabase.from("audit_logs").insert({
    institute_id: membership.institute_id, actor_user_id: userId,
    action: "learning_resource.removed", target_type: "learning_material", target_id: materialId
  });
  revalidatePath("/teacher");
  revalidatePath("/student");
  redirect("/teacher?removed=1");
}
