import Link from "next/link";

export const metadata = {
  title: "Privacy and data | AI Study Mate",
  description: "How AI Study Mate handles account, learning, AI tutoring and optional voice data."
};

const sections = [
  {
    title: "Information the platform uses",
    body: "AI Study Mate processes account details such as email address, display name, institute membership and assigned role. It also stores academic information needed to operate the learning space, including class and batch enrolments, teacher assignments, published learning resources, assessment submissions and progress."
  },
  {
    title: "When a student uses AI Teacher",
    body: "AI tutoring is optional and requires recorded consent. To generate a response, the server sends the student's question, recent conversation context, selected subject and language, and relevant published institute learning materials to the Google Gemini API. The application stores the conversation in Supabase so the student can continue the current chat. Provider data handling is governed by the provider terms that apply to the institute's API account; this page does not promise provider-side retention or training settings."
  },
  {
    title: "Who can see AI conversations",
    body: "The normal institute and teacher workspaces do not display private AI chat transcripts. Student chat access is restricted through server-side authorization and database policies. Institute staff can still manage the student's institute membership and academic records through their assigned permissions."
  },
  {
    title: "Optional voice features",
    body: "Voice input uses the speech-recognition capability provided by the student's browser or device. The application does not upload or store microphone audio itself. The browser or operating-system speech service may process audio under its own provider terms. Voice input is optional and starts only when the student chooses it."
  },
  {
    title: "Student controls",
    body: "Students can choose whether to enable AI tutoring and can withdraw that consent later. Withdrawing consent stops new AI tutoring requests. Students can delete the current saved AI chat session from the AI Teacher workspace. Account, academic-record or broader data deletion requests should be made to the institute administrator."
  },
  {
    title: "Retention",
    body: "An automatic expiry schedule for AI chat history is not currently configured. The institute must define and communicate its retention period and deletion process before inviting real learners. Do not use this pilot environment for sensitive personal information."
  }
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-6 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="AI Study Mate home">
          <span className="grid size-10 place-items-center rounded-xl bg-[var(--accent)] font-bold text-white">A</span>
          <span className="font-bold tracking-tight">AI Study Mate</span>
        </Link>
        <Link href="/login" className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white">Institute sign in</Link>
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-700">Privacy information</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">Know what happens to your learning data.</h1>
        <p className="mt-6 max-w-3xl text-base leading-8 text-[var(--muted)]">This page explains the current technical behavior of AI Study Mate. It is written for students, families and institute teams so they can understand the main data flows before using the platform.</p>
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
          <strong>Important for institutes:</strong> This technical summary is not a substitute for your institute&apos;s formal privacy notice or legal advice. Before inviting learners, the institute must review its applicable privacy and safeguarding requirements, consent process, retention period, support contact and any parent or guardian permissions that may be required.
        </div>

        <div className="mt-10 space-y-4">
          {sections.map((section, index) => (
            <section key={section.title} className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm sm:p-7">
              <div className="flex items-start gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-xs font-bold text-violet-700">0{index + 1}</span>
                <div>
                  <h2 className="text-lg font-bold">{section.title}</h2>
                  <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{section.body}</p>
                </div>
              </div>
            </section>
          ))}
        </div>

        <section className="mt-10 rounded-2xl bg-[#17172d] p-6 text-white sm:p-8">
          <h2 className="text-xl font-bold">Questions or data requests?</h2>
          <p className="mt-3 text-sm leading-7 text-indigo-100/80">For account access, corrections, membership or data requests, contact your institute administrator. The institute should provide students and families with a clear support contact before the pilot begins.</p>
          <Link href="/" className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#25234a]">Back to AI Study Mate</Link>
        </section>
        <p className="mt-8 text-xs text-[var(--muted)]">Last updated: 21 December 2026.</p>
      </section>
    </main>
  );
}
