"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const value = (data: FormData, key: string, max: number) => String(data.get(key) ?? "").trim().slice(0, max);
const done = () => { revalidatePath("/institute"); revalidatePath("/institute/academics"); redirect("/institute/academics?created=1"); };

export async function createAcademicYear(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const name = value(formData, "name", 80);
  const starts_on = value(formData, "starts_on", 10);
  const ends_on = value(formData, "ends_on", 10);
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(starts_on) || !/^\d{4}-\d{2}-\d{2}$/.test(ends_on) || starts_on > ends_on) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("academic_years").insert({ institute_id: membership.institute_id, name, starts_on, ends_on });
  if (error) redirect("/institute/academics?error=save");
  done();
}

export async function createCourse(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const name = value(formData, "name", 160);
  const code = value(formData, "code", 40) || null;
  const description = value(formData, "description", 500) || null;
  if (name.length < 2) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("courses").insert({ institute_id: membership.institute_id, name, code, description, status: "active" });
  if (error) redirect("/institute/academics?error=save");
  done();
}

export async function createClass(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const name = value(formData, "name", 100);
  const level = value(formData, "level", 60) || null;
  const academic_year_id = value(formData, "academic_year_id", 36);
  if (!name || !UUID.test(academic_year_id)) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("classes").insert({ institute_id: membership.institute_id, academic_year_id, name, level });
  if (error) redirect("/institute/academics?error=save");
  done();
}

export async function createBatch(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const name = value(formData, "name", 100);
  const class_id = value(formData, "class_id", 36);
  if (!name || !UUID.test(class_id)) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("batches").insert({ institute_id: membership.institute_id, class_id, name, status: "active" });
  if (error) redirect("/institute/academics?error=save");
  done();
}

export async function createSubject(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const name = value(formData, "name", 120);
  const code = value(formData, "code", 40) || null;
  if (!name) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("subjects").insert({ institute_id: membership.institute_id, name, code });
  if (error) redirect("/institute/academics?error=save");
  done();
}

export async function createTopic(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const title = value(formData, "title", 200);
  const subject_id = value(formData, "subject_id", 36);
  const parent = value(formData, "parent_topic_id", 36);
  const sort_order = Number(value(formData, "sort_order", 8) || 0);
  if (!title || !UUID.test(subject_id) || !Number.isInteger(sort_order) || Math.abs(sort_order) > 100000) redirect("/institute/academics?error=invalid");
  if (parent && !UUID.test(parent)) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("topics").insert({
    institute_id: membership.institute_id, subject_id, title,
    parent_topic_id: parent || null, sort_order
  });
  if (error) redirect("/institute/academics?error=save");
  done();
}


export async function setAcademicYearActive(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const id = value(formData, "id", 36);
  const is_active = value(formData, "is_active", 5) === "true";
  if (!UUID.test(id)) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("academic_years").update({ is_active })
    .eq("institute_id", membership.institute_id).eq("id", id);
  if (error) redirect("/institute/academics?error=save");
  revalidatePath("/institute/academics");
  redirect("/institute/academics?changed=1");
}

export async function setCourseStatus(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const id = value(formData, "id", 36);
  const status = value(formData, "status", 12);
  if (!UUID.test(id) || !["active", "archived"].includes(status)) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("courses").update({ status })
    .eq("institute_id", membership.institute_id).eq("id", id);
  if (error) redirect("/institute/academics?error=save");
  revalidatePath("/institute/academics");
  redirect("/institute/academics?changed=1");
}

export async function setBatchStatus(formData: FormData) {
  const { supabase, membership } = await requireInstituteRole(["owner", "admin"]);
  const id = value(formData, "id", 36);
  const status = value(formData, "status", 12);
  if (!UUID.test(id) || !["active", "archived"].includes(status)) redirect("/institute/academics?error=invalid");
  const { error } = await supabase.from("batches").update({ status })
    .eq("institute_id", membership.institute_id).eq("id", id);
  if (error) redirect("/institute/academics?error=save");
  revalidatePath("/institute/academics");
  redirect("/institute/academics?changed=1");
}
