import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRoleHome } from "./redirects";

type Membership = {
  institute_id: string;
  role: string;
  institutes: { name: string; slug: string; status: string } | null;
};

export async function requireInstituteRole(allowedRoles: string[]) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data, error } = await supabase
    .from("institute_members")
    .select("institute_id,role,institutes!institute_members_institute_id_fkey!inner(name,slug,status)")
    .eq("user_id", userId)
    .eq("status", "active")
    .eq("institutes.status", "active");

  if (error) { console.error("[requireInstituteRole] membership query error", error.code); redirect("/access-pending"); }
  const memberships = (data ?? []) as unknown as Membership[];
  if (memberships.length === 0) { console.error("[requireInstituteRole] no active memberships", { allowedRoles }); redirect("/access-pending"); }

  const cookieStore = await cookies();
  const selectedId = cookieStore.get("active-institute")?.value;
  let membership = selectedId ? memberships.find((item) => item.institute_id === selectedId) : undefined;

  if (!membership && memberships.length === 1) membership = memberships[0];
  if (!membership) { console.error("[requireInstituteRole] selected institute did not match", { membershipCount: memberships.length, selectedInstituteCookiePresent: Boolean(selectedId), roles: memberships.map((item) => item.role), allowedRoles }); redirect("/dashboard"); }
  if (!allowedRoles.includes(membership.role)) { console.error("[requireInstituteRole] role not allowed", { role: membership.role, allowedRoles }); redirect(getRoleHome(membership.role)); }

  return { supabase, userId, membership };
}
