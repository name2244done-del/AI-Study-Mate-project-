"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function updateMemberStatus(formData: FormData) {
  const memberId = String(formData.get("member_id") ?? "");
  const nextStatus = String(formData.get("status") ?? "");
  if (!UUID.test(memberId) || !["active", "suspended", "removed"].includes(nextStatus)) {
    redirect("/institute/people?error=invalid");
  }

  const { userId, membership } = await requireInstituteRole(["owner", "admin"]);
  const instituteId = membership.institute_id;
  const admin = createAdminClient();

  const { data: target, error: targetError } = await admin
    .from("institute_members")
    .select("id,user_id,role,status")
    .eq("id", memberId)
    .eq("institute_id", instituteId)
    .maybeSingle();

  if (targetError || !target || target.user_id === userId || target.role === "owner") {
    redirect("/institute/people?error=not-allowed");
  }
  if (membership.role === "admin" && target.role !== "teacher" && target.role !== "student") {
    redirect("/institute/people?error=not-allowed");
  }
  if (target.status === "invited" || target.status === "removed" ||
      (nextStatus === "active" && target.status !== "suspended")) {
    redirect("/institute/people?error=invalid-transition");
  }

  const { data: updated, error } = await admin.from("institute_members")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", memberId)
    .eq("institute_id", instituteId)
    .eq("status", target.status)
    .select("id")
    .maybeSingle();
  if (error || !updated) redirect("/institute/people?error=update");

  const { error: auditError } = await admin.from("audit_logs").insert({
    institute_id: instituteId,
    actor_user_id: userId,
    action: `member.${nextStatus}`,
    target_type: "institute_member",
    target_id: memberId,
    metadata: { previous_status: target.status, role: target.role }
  });
  if (auditError) {
    await admin.from("institute_members").update({ status: target.status, updated_at: new Date().toISOString() })
      .eq("id", memberId).eq("institute_id", instituteId).eq("status", nextStatus);
    redirect("/institute/people?error=audit");
  }

  revalidatePath("/institute");
  revalidatePath("/institute/people");
  redirect("/institute/people?updated=1");
}
