export type InviteRole = "student" | "teacher" | "admin";
export type CallerRole = "owner" | "admin" | "teacher" | "student";

export function canInviteRole(callerRole: string, targetRole: string): targetRole is InviteRole {
  if (callerRole === "owner") return ["student", "teacher", "admin"].includes(targetRole);
  if (callerRole === "admin") return ["student", "teacher"].includes(targetRole);
  return false;
}
