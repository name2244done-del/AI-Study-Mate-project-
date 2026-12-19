"use client";

import { useEffect, useRef, useState } from "react";

type Session = { id: string; title: string; language: string; subject: string | null; updated_at: string };
type Message = { id?: string; role: "user" | "assistant"; content: string };
type Language = "en" | "hi" | "or";

const copy = {
  en: { consentTitle:"Before you start", consent:"AI Study Mate will use your questions and selected institute study materials to generate tutoring replies. Your chat is private to your account and is not shown to institute staff in this workspace. AI can make mistakes. You can stop using it at any time. Chat history is stored in your account until the retention/deletion controls are available; do not enter passwords or sensitive personal information.", accept:"I understand and agree", title:"Your AI teacher", subtitle:"Ask questions, revise a topic, or request a step-by-step explanation.", placeholder:"Ask your study question…", send:"Send", new:"New chat", unavailable:"AI service is not configured yet. Your chat has not been sent to an AI provider. The institute administrator must configure an approved provider and budget first.", error:"Something went wrong. Please try again.", empty:"Start with a topic you are studying.", subject:"Subject (optional)", privacy:"Only use this for learning. Do not submit passwords or sensitive personal details." },
  hi: { consentTitle:"शुरू करने से पहले", consent:"AI Study Mate आपके सवालों और संस्थान की चुनी हुई अध्ययन सामग्री का उपयोग जवाब देने के लिए करेगा। इस चैट की सामग्री आपके खाते तक निजी है और इस workspace में संस्थान के कर्मचारियों को नहीं दिखाई जाती। AI से गलती हो सकती है। आप कभी भी इसका उपयोग बंद कर सकते हैं। चैट इतिहास आपके खाते में तब तक रहेगा जब तक retention/deletion controls उपलब्ध नहीं होते। पासवर्ड या संवेदनशील निजी जानकारी न डालें।", accept:"मैं समझता/समझती हूँ और सहमत हूँ", title:"आपका AI शिक्षक", subtitle:"सवाल पूछें, विषय दोहराएँ या चरण-दर-चरण समझाने को कहें।", placeholder:"अपना पढ़ाई का सवाल लिखें…", send:"भेजें", new:"नई चैट", unavailable:"AI सेवा अभी configure नहीं है। आपका संदेश किसी AI provider को नहीं भेजा गया। पहले संस्थान को approved provider और budget configure करना होगा।", error:"कुछ गलत हुआ। फिर कोशिश करें।", empty:"जिस विषय को पढ़ रहे हैं, उससे शुरुआत करें।", subject:"विषय (वैकल्पिक)", privacy:"इसे केवल पढ़ाई के लिए उपयोग करें। पासवर्ड या संवेदनशील निजी जानकारी न डालें।" },
  or: { consentTitle:"ଆରମ୍ଭ କରିବା ପୂର୍ବରୁ", consent:"AI Study Mate ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଏବଂ ଅନୁଷ୍ଠାନର ଚୟନିତ ପାଠ୍ୟସାମଗ୍ରୀ ବ୍ୟବହାର କରି ଶିକ୍ଷା ସହାୟତା ଦେବ। ଏହି ଚାଟ୍ ଆପଣଙ୍କ ଆକାଉଣ୍ଟ ପାଇଁ ବ୍ୟକ୍ତିଗତ ଏବଂ ଏହି workspace ରେ ଅନୁଷ୍ଠାନ କର୍ମଚାରୀଙ୍କୁ ଦେଖାଯାଏ ନାହିଁ। AI ଭୁଲ କରିପାରେ। ଆପଣ ଯେକୌଣସି ସମୟରେ ବନ୍ଦ କରିପାରିବେ। retention/deletion controls ଉପଲବ୍ଧ ହେବା ପର୍ଯ୍ୟନ୍ତ ଚାଟ୍ ଇତିହାସ ଆପଣଙ୍କ ଆକାଉଣ୍ଟରେ ରହିବ। ପାସୱାର୍ଡ କିମ୍ବା ସମ୍ବେଦନଶୀଳ ବ୍ୟକ୍ତିଗତ ସୂଚନା ଦିଅନ୍ତୁ ନାହିଁ।", accept:"ମୁଁ ବୁଝିଲି ଏବଂ ସମ୍ମତ", title:"ଆପଣଙ୍କ AI ଶିକ୍ଷକ", subtitle:"ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ, ବିଷୟ ପୁନରାବୃତ୍ତି କରନ୍ତୁ କିମ୍ବା ପଦକ୍ରମରେ ବୁଝାଇବାକୁ କୁହନ୍ତୁ।", placeholder:"ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ…", send:"ପଠାନ୍ତୁ", new:"ନୂଆ ଚାଟ୍", unavailable:"AI ସେବା ଏପର୍ଯ୍ୟନ୍ତ configure ହୋଇନାହିଁ। ଆପଣଙ୍କ ବାର୍ତ୍ତା AI provider କୁ ପଠାଯାଇନାହିଁ। ପ୍ରଥମେ ଅନୁଷ୍ଠାନକୁ approved provider ଏବଂ budget configure କରିବାକୁ ପଡ଼ିବ।", error:"କିଛି ତ୍ରୁଟି ହୋଇଛି। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।", empty:"ଆପଣ ପଢ଼ୁଥିବା ବିଷୟରୁ ଆରମ୍ଭ କରନ୍ତୁ।", subject:"ବିଷୟ (ଇଚ୍ଛାଧୀନ)", privacy:"ଏହାକୁ କେବଳ ପଢ଼ା ପାଇଁ ବ୍ୟବହାର କରନ୍ତୁ। ପାସୱାର୍ଡ କିମ୍ବା ସମ୍ବେଦନଶୀଳ ସୂଚନା ଦିଅନ୍ତୁ ନାହିଁ।" }
} as const;

export function AiTutorChat({ initialSessions, consentGranted }: { initialSessions: Session[]; consentGranted: boolean }) {
  const [language, setLanguage] = useState<Language>("en");
  const [consented, setConsented] = useState(consentGranted);
  const [sessions, setSessions] = useState(initialSessions);
  const [sessionId, setSessionId] = useState<string | null>(initialSessions[0]?.id ?? null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const t = copy[language];

  useEffect(() => {
    if (!sessionId || !consented) { setMessages([]); return; }
    let cancelled = false;
    fetch("/api/ai-tutor/sessions/" + sessionId, { cache: "no-store" })
      .then(async r => { if (!r.ok) throw new Error("load"); return r.json(); })
      .then(data => { if (!cancelled) setMessages(data.messages ?? []); })
      .catch(() => { if (!cancelled) setNotice(t.error); });
    return () => { cancelled = true; };
  }, [sessionId, consented, t.error]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function acceptConsent() {
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/ai-tutor/consent", { method:"POST" });
      if (!response.ok) throw new Error("consent");
      setConsented(true);
    } catch { setNotice(t.error); } finally { setBusy(false); }
  }

  async function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    setBusy(true); setNotice(""); setDraft("");
    const optimistic: Message = { role:"user", content };
    setMessages(previous => [...previous, optimistic]);
    try {
      const response = await fetch("/api/ai-tutor/chat", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ sessionId, message:content, language, subject:subject.trim() || null })
      });
      const data = await response.json();
      if (!response.ok) {
        setMessages(previous => previous.slice(0, -1));
        setDraft(content);
        setNotice(data.error === "AI_NOT_CONFIGURED" ? t.unavailable : data.error === "RATE_LIMIT" ? "Daily study limit reached. Please continue tomorrow." : t.error);
        return;
      }
      setSessionId(data.sessionId);
      setMessages(previous => [...previous, { role:"assistant", content:data.reply }]);
      if (data.createdSession) setSessions(previous => [{id:data.sessionId,title:data.title,language,subject:subject||null,updated_at:new Date().toISOString()}, ...previous]);
    } catch {
      setMessages(previous => previous.slice(0, -1)); setDraft(content); setNotice(t.error);
    } finally { setBusy(false); }
  }

  function startNew() { setSessionId(null); setMessages([]); setSubject(""); setNotice(""); }

  if (!consented) return <section className="mx-auto max-w-2xl rounded-3xl border border-[var(--border)] bg-white p-6 shadow-sm sm:p-8">
    <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Privacy & consent</p><h2 className="mt-3 text-xl font-semibold">{t.consentTitle}</h2><p className="mt-3 text-sm leading-7 text-[var(--muted)]">{t.consent}</p>
    <button disabled={busy} onClick={acceptConsent} className="mt-6 w-full rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{t.accept}</button>
    {notice?<p role="alert" className="mt-3 text-sm text-rose-700">{notice}</p>:null}
  </section>;

  return <section className="grid min-h-[68vh] gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
    <aside className="rounded-2xl border border-[var(--border)] bg-white p-4">
      <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Study sessions</h2><button onClick={startNew} className="rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">{t.new}</button></div>
      <div className="mt-4 space-y-2">{sessions.map(s=><button key={s.id} onClick={()=>setSessionId(s.id)} className={"w-full rounded-xl px-3 py-3 text-left text-sm "+(sessionId===s.id?"bg-violet-50 text-violet-800":"hover:bg-slate-50")}>{s.title}</button>)}{!sessions.length?<p className="text-sm text-[var(--muted)]">{t.empty}</p>:null}</div>
    </aside>
    <div className="flex min-h-[68vh] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] p-4 sm:p-5"><div><h2 className="font-semibold">{t.title}</h2><p className="mt-1 text-xs text-[var(--muted)]">{t.subtitle}</p></div>
        <select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value as Language)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"><option value="en">English</option><option value="hi">हिन्दी</option><option value="or">ଓଡ଼ିଆ</option></select>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4 sm:p-6">
        {!messages.length?<div className="mx-auto mt-12 max-w-md text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-xl">✦</div><h3 className="mt-4 font-semibold">{t.empty}</h3><p className="mt-2 text-sm text-[var(--muted)]">{t.privacy}</p></div>:null}
        {messages.map((m,i)=><div key={m.id??i} className={"flex "+(m.role==="user"?"justify-end":"justify-start")}><div className={"max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-7 "+(m.role==="user"?"bg-violet-700 text-white":"border border-[var(--border)] bg-white text-slate-800")}>{m.content}</div></div>)}
        {busy?<p className="text-xs text-[var(--muted)]">AI teacher is preparing a response…</p>:null}<div ref={endRef}/>
      </div>
      <form onSubmit={sendMessage} className="border-t border-[var(--border)] p-3 sm:p-4">
        <label className="sr-only" htmlFor="ai-subject">{t.subject}</label><input id="ai-subject" value={subject} onChange={e=>setSubject(e.target.value)} maxLength={120} placeholder={t.subject} className="mb-2 w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm outline-none focus:border-violet-400"/>
        <div className="flex items-end gap-2"><textarea value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} rows={2} placeholder={t.placeholder} className="min-h-12 flex-1 resize-y rounded-xl border border-[var(--border)] px-3 py-3 text-sm outline-none focus:border-violet-400" /><button disabled={busy||!draft.trim()} className="rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{t.send}</button></div>
        {notice?<p role="alert" className="mt-2 text-sm text-rose-700">{notice}</p>:null}
      </form>
    </div>
  </section>;
}
