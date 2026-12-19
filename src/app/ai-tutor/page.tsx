import Link from "next/link";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";
import { signOut } from "@/app/login/actions";
import { AiTutorChat } from "./tutor-chat";

export const dynamic = "force-dynamic";

export default async function AiTutorPage() {
  const { supabase, userId, membership } = await requireInstituteRole(["student"]);
  const { data: consent } = await supabase.from("consent_records")
    .select("status,policy_version,created_at")
    .eq("institute_id", membership.institute_id)
    .eq("user_id", userId)
    .eq("consent_type", "ai_tutoring")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const hasConsent = consent?.status === "granted";
  const { data: sessions } = hasConsent
    ? await supabase.from("ai_chat_sessions").select("id,title,language,subject,updated_at")
      .eq("institute_id", membership.institute_id).eq("user_id", userId)
      .order("updated_at", { ascending: false }).limit(20)
    : { data: [] as {id:string;title:string;language:string;subject:string|null;updated_at:string}[] };

  return <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5">
      <div><Link href="/student" className="text-sm font-medium text-violet-700">← Student space</Link><h1 className="mt-2 text-2xl font-semibold">AI Study Mate</h1><p className="mt-1 text-sm text-[var(--muted)]">{membership.institutes?.name ?? "Your institute"} · Private study assistant</p></div>
      <form action={signOut}><button className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium">Sign out</button></form>
    </header>
    <div className="mt-6"><AiTutorChat initialSessions={sessions ?? []} consentGranted={hasConsent} /></div>
    <p className="mt-5 text-xs leading-5 text-[var(--muted)]">AI responses can be inaccurate. Check important facts with your teacher or course materials. Your individual chat is private to your account; institute staff do not receive its contents through this workspace.</p>
  </main>;
}
