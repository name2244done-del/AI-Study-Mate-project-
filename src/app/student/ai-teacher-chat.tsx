"use client";

import { useState } from "react";
import { ReadAloudButton, VoiceInputButton } from "./voice-controls";

type Message = { role: "user" | "assistant"; content: string };
const copy = {
  en: { title: "AI Teacher", intro: "Ask questions, understand concepts, and practise step by step.", consentTitle: "Privacy before you begin", consent: "Your questions and AI replies are saved privately to your student account. Institute staff cannot read your chat content. The AI provider processes your question to generate a reply. Avoid sharing personal or sensitive information. You can stop using this feature at any time.", accept: "I understand and agree to use AI tutoring", start: "Enable AI Teacher", subject: "Subject (optional)", placeholder: "Ask your study question…", send: "Send question", setup: "AI Teacher is temporarily unavailable while the institute verifies a provider approved for student use.", limit: "Daily limit: 20 questions.", withdraw: "Withdraw consent", deleteHistory: "Delete saved chat history", historyNote: "AI tutoring is turned off. Your saved chat stays private until you delete it." },
  hi: { title: "AI शिक्षक", intro: "सवाल पूछें, विषय समझें और चरण-दर-चरण अभ्यास करें।", consentTitle: "शुरू करने से पहले गोपनीयता", consent: "आपके सवाल और AI के जवाब आपके विद्यार्थी खाते में निजी रूप से सहेजे जाएंगे। संस्थान के कर्मचारी आपकी चैट नहीं पढ़ सकते। जवाब बनाने के लिए AI प्रदाता आपके सवाल को संसाधित करेगा। निजी या संवेदनशील जानकारी साझा न करें।", accept: "मैं समझता/समझती हूँ और AI ट्यूटर उपयोग करने के लिए सहमत हूँ", start: "AI शिक्षक चालू करें", subject: "विषय (वैकल्पिक)", placeholder: "अपना पढ़ाई का सवाल लिखें…", send: "सवाल भेजें", setup: "AI शिक्षक अभी अस्थायी रूप से बंद है। संस्थान पहले विद्यार्थियों के लिए उपयुक्त AI प्रदाता की जाँच कर रहा है।", limit: "दैनिक सीमा: 20 सवाल।", withdraw: "सहमति वापस लें", deleteHistory: "सहेजी गई चैट हटाएँ", historyNote: "AI ट्यूटर बंद है। आपकी सहेजी गई चैट निजी रहेगी, जब तक आप उसे हटाते नहीं हैं।" },
  or: { title: "AI ଶିକ୍ଷକ", intro: "ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ, ବିଷୟ ବୁଝନ୍ତୁ ଏବଂ ପଦକ୍ଷେପ ଅନୁସାରେ ଅଭ୍ୟାସ କରନ୍ତୁ।", consentTitle: "ଆରମ୍ଭ ପୂର୍ବରୁ ଗୋପନୀୟତା", consent: "ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଏବଂ AI ଉତ୍ତର ଆପଣଙ୍କ ଛାତ୍ର ଆକାଉଣ୍ଟରେ ବ୍ୟକ୍ତିଗତ ଭାବେ ସଞ୍ଚୟ ହେବ। ଅନୁଷ୍ଠାନର କର୍ମଚାରୀ ଆପଣଙ୍କ ଚାଟ୍ ପଢ଼ିପାରିବେ ନାହିଁ। ଉତ୍ତର ପାଇଁ AI ପ୍ରଦାନକାରୀ ଆପଣଙ୍କ ପ୍ରଶ୍ନ ପ୍ରକ୍ରିୟାକରଣ କରିବେ। ବ୍ୟକ୍ତିଗତ କିମ୍ବା ସମ୍ବେଦନଶୀଳ ସୂଚନା ଦିଅନ୍ତୁ ନାହିଁ।", accept: "ମୁଁ ବୁଝିଛି ଏବଂ AI ଟ୍ୟୁଟର ବ୍ୟବହାରକୁ ସମ୍ମତି ଦେଉଛି", start: "AI ଶିକ୍ଷକ ଚାଲୁ କରନ୍ତୁ", subject: "ବିଷୟ (ଇଚ୍ଛାଧୀନ)", placeholder: "ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ…", send: "ପ୍ରଶ୍ନ ପଠାନ୍ତୁ", setup: "AI ଶିକ୍ଷକ ବର୍ତ୍ତମାନ ସାମୟିକ ଭାବେ ବନ୍ଦ ଅଛି। ଅନୁଷ୍ଠାନ ପ୍ରଥମେ ଛାତ୍ରଛାତ୍ରୀଙ୍କ ପାଇଁ ଉପଯୁକ୍ତ AI ପ୍ରଦାନକାରୀ ଯାଞ୍ଚ କରୁଛି।", limit: "ଦୈନିକ ସୀମା: ୨୦ଟି ପ୍ରଶ୍ନ।", withdraw: "ସମ୍ମତି ପ୍ରତ୍ୟାହାର କରନ୍ତୁ", deleteHistory: "ସଞ୍ଚିତ ଚାଟ୍ ହଟାନ୍ତୁ", historyNote: "AI ଟ୍ୟୁଟର ବନ୍ଦ ଅଛି। ଆପଣ ହଟାଇବା ପର୍ଯ୍ୟନ୍ତ ସଞ୍ଚିତ ଚାଟ୍ ବ୍ୟକ୍ତିଗତ ରହିବ।" }
};

export default function AITeacherChat({ aiConfigured, consentGiven, initialSessionId = null, initialMessages = [] }: { aiConfigured: boolean; consentGiven: boolean; initialSessionId?: string | null; initialMessages?: Message[] }) {
  const [language, setLanguage] = useState<"en"|"hi"|"or">("en");
  const [consented, setConsented] = useState(consentGiven);
  const [accepted, setAccepted] = useState(false);
  const [subject, setSubject] = useState("");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [sessionId, setSessionId] = useState<string|null>(initialSessionId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = copy[language];

  async function enable() {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/ai-teacher/consent", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save consent.");
      setConsented(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save consent."); }
    finally { setBusy(false); }
  }

  async function withdrawConsent() {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/ai-teacher/consent", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Consent could not be withdrawn.");
      setConsented(false);
      setAccepted(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Consent could not be withdrawn."); }
    finally { setBusy(false); }
  }

  async function deleteChat() {
    if (!sessionId || busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/ai-teacher/chat", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete chat.");
      setMessages([]);
      setSessionId(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete chat."); }
    finally { setBusy(false); }
  }

  async function send() {
    const question = draft.trim();
    if (!question || busy) return;
    setBusy(true); setError(""); setDraft("");
    setMessages((old) => [...old, { role: "user", content: question }]);
    try {
      const res = await fetch("/api/ai-teacher/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: question, sessionId, language, subject }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The AI tutor is unavailable.");
      setSessionId(data.sessionId);
      setMessages((old) => [...old, { role: "assistant", content: data.answer }]);
    } catch (e) {
      setMessages((old) => old.filter((m, i) => !(m.role === "user" && i === old.length - 1)));
      setDraft(question);
      setError(e instanceof Error ? e.message : "The AI tutor is unavailable.");
    } finally { setBusy(false); }
  }

  return <section className="mt-8 rounded-3xl border border-[var(--border)] bg-white p-5 shadow-sm sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Personal learning assistant</p><h2 className="mt-1 text-xl font-semibold">{t.title}</h2><p className="mt-1 text-sm text-[var(--muted)]">{t.intro}</p></div><label className="text-sm"><span className="sr-only">Language</span><select value={language} onChange={e=>setLanguage(e.target.value as "en"|"hi"|"or")} className="rounded-xl border border-[var(--border)] bg-white px-3 py-2"><option value="en">English</option><option value="hi">हिन्दी</option><option value="or">ଓଡ଼ିଆ</option></select></label></div>
    {!consented ? <><div className="mt-5 rounded-2xl bg-violet-50 p-4"><h3 className="font-semibold">{t.consentTitle}</h3><p className="mt-2 text-sm leading-6">{t.consent}</p><label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-1"/><span>{t.accept}</span></label><button disabled={!accepted||busy} onClick={enable} className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{t.start}</button></div>{sessionId?<div className="mt-3 rounded-xl border border-[var(--border)] p-4"><p className="text-xs leading-5 text-[var(--muted)]">{t.historyNote}</p><button type="button" disabled={busy} onClick={deleteChat} className="mt-2 text-xs font-semibold text-rose-700 disabled:opacity-40">{t.deleteHistory}</button></div>:null}</> : <><p className="mt-3 text-xs text-[var(--muted)]">{t.limit}</p><div className="mt-4 min-h-40 space-y-3 rounded-2xl bg-slate-50 p-4" aria-live="polite">{messages.length ? messages.map((m,i)=><div key={i} className={m.role==="user"?"ml-8 rounded-2xl bg-violet-100 p-3 text-sm":"mr-8 rounded-2xl border border-[var(--border)] bg-white p-3 text-sm leading-6"}><p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">{m.role==="user"?"You":"AI Teacher"}</p><p className="whitespace-pre-wrap">{m.content}</p>{m.role==="assistant"?<ReadAloudButton text={m.content} language={language}/>:null}</div>) : <p className="py-8 text-center text-sm text-[var(--muted)]">{aiConfigured ? "Ask a question to begin your private study session." : t.setup}</p>}{busy?<p className="text-sm text-[var(--muted)]">Thinking…</p>:null}</div><div className="mt-3 flex flex-wrap justify-between gap-3"><button type="button" disabled={busy} onClick={withdrawConsent} className="text-xs font-medium text-amber-700 disabled:opacity-40">{t.withdraw}</button><button type="button" disabled={!sessionId||busy} onClick={deleteChat} className="text-xs font-medium text-rose-700 disabled:opacity-40">Delete this private chat</button></div><div className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr_auto_auto]"><input value={subject} onChange={e=>setSubject(e.target.value)} maxLength={120} placeholder={t.subject} className="rounded-xl border border-[var(--border)] px-3 py-3 text-sm"/><textarea value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} disabled={!aiConfigured||busy} rows={2} placeholder={t.placeholder} className="resize-y rounded-xl border border-[var(--border)] px-3 py-3 text-sm"/><VoiceInputButton language={language} disabled={!aiConfigured||busy} onTranscript={(transcript)=>setDraft(old=>old?old+" "+transcript:transcript)}/><button disabled={!aiConfigured||!draft.trim()||busy} onClick={send} className="rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"…":t.send}</button></div></>}
    {error?<p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>:null}
  </section>;
}
