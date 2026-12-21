export const ROLE_HOME = {
  owner: "/institute",
  admin: "/institute",
  teacher: "/teacher",
  student: "/student"
} as const;

export type InstituteRole = keyof typeof ROLE_HOME;

export function getRoleHome(role: string) {
  return role in ROLE_HOME ? ROLE_HOME[role as InstituteRole] : "/access-pending";
}

export function getSafeAuthNext(value: string | null) {
  if (value === "/auth/accept-invite" || value === "/reset-password") {
    return value;
  }

  return "/dashboard";
}
