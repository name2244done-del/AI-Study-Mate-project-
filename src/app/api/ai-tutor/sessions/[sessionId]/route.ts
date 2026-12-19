import { NextResponse } from "next/server";
import { requireInstituteRole } from "@/lib/auth/require-institute-role";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ sessionId: string }> }) {
  const { supabase, userId, membership } = await requireInstituteRole(["student"]);
  const { sessionId } = await context.params;
  const { data: session, error } = await supabase.from("ai_chat_sessions").select("id")
    .eq("id", sessionId).eq("institute_id", membership.institute_id).eq("user_id", userId).maybeSingle();
  if (error || !session) return NextResponse.json({ error:"SESSION_NOT_FOUND" }, { status:404 });
  const { data: messages, error: messageError } = await supabase.from("ai_chat_messages")
    .select("id,role,content,created_at").eq("session_id", sessionId)
    .eq("institute_id", membership.institute_id).eq("user_id", userId).order("created_at", { ascending:true }).limit(100);
  if (messageError) return NextResponse.json({ error:"MESSAGES_UNAVAILABLE" }, { status:500 });
  return NextResponse.json({ messages: messages ?? [] }, { headers: { "Cache-Control":"private, no-store" } });
}
