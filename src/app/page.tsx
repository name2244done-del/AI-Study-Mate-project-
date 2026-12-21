import Link from "next/link";

const features = [
  { icon: "✦", title: "Personal AI Teacher", text: "Students can ask questions, explore concepts and get step-by-step explanations in English, Hindi or Odia. Access follows institute consent and provider settings." },
  { icon: "▤", title: "Learning materials", text: "Teachers can prepare notes and topic explanations for their assigned classes. Published resources appear in the right student learning space." },
  { icon: "✓", title: "Practice and progress", text: "Teachers can create multiple-choice assessments, while students practise and review their own submitted results." },
  { icon: "⌂", title: "Institute workspace", text: "Manage people, invitations, academic years, classes, batches, subjects, enrolments and teacher assignments from one place." },
  { icon: "◉", title: "Voice-friendly learning", text: "On supported browsers, students can dictate a question and listen to an answer. Microphone use is optional and starts only when requested." },
  { icon: "◎", title: "Privacy by design", text: "Institute-issued accounts, role-based access and tenant-scoped data help keep each institute's workspace separate." }
];

const roles = [
  { label: "Institute owners & admins", detail: "Set up your institute, invite people, organise academics and prepare the learning environment.", href: "/login" },
  { label: "Teachers", detail: "Work with assigned classes, publish learning materials and build practice assessments.", href: "/login" },
  { label: "Students", detail: "Open your institute learning space, study shared materials, practise and use AI tutoring when enabled.", href: "/login" }
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[620px] bg-[radial-gradient(ellipse_at_top_left,rgba(124,105,255,0.16),transparent_58%),radial-gradient(ellipse_at_top_right,rgba(58,190,170,0.12),transparent_48%)]" />
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="AI Study Mate home">
          <span className="grid size-11 place-items-center rounded-2xl bg-[var(--accent)] text-lg font-bold text-white shadow-lg shadow-violet-900/15">A</span>
          <span><span className="block text-base font-bold tracking-tight">AI Study Mate</span><span className="block text-[11px] font-medium tracking-wide text-[var(--muted)]">LEARN · PRACTISE · GROW</span></span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm font-medium text-[var(--muted)] md:flex">
          <a href="#features" className="transition hover:text-[var(--foreground)]">Features</a>
          <a href="#how-it-works" className="transition hover:text-[var(--foreground)]">How it works</a>
          <a href="#privacy" className="transition hover:text-[var(--foreground)]">Privacy</a>
        </nav>
        <Link href="/login" className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-900/15 transition hover:-translate-y-0.5 hover:opacity-90 focus:outline-none focus:ring-4 focus:ring-violet-200">Institute sign in <span aria-hidden="true">→</span></Link>
      </header>

      <section className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:pb-28 lg:pt-20">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-200/80 bg-white/80 px-3.5 py-2 text-xs font-semibold text-violet-800 shadow-sm">
            <span className="size-2 rounded-full bg-emerald-500" /> A learning space built around your institute
          </div>
          <h1 className="mt-7 max-w-3xl text-4xl font-bold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-[4.25rem]">A little more support can change the way you <span className="bg-gradient-to-r from-violet-700 to-indigo-500 bg-clip-text text-transparent">learn.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-[var(--muted)] sm:text-lg">AI Study Mate brings students, teachers and institutes into one organised learning space—with multilingual AI tutoring, shared study materials and meaningful practice.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/login" className="rounded-xl bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/15 transition hover:-translate-y-0.5 hover:opacity-90">Sign in to your institute <span aria-hidden="true">→</span></Link>
            <a href="#features" className="rounded-xl border border-[var(--border)] bg-white/80 px-6 py-3.5 text-sm font-semibold transition hover:border-violet-300 hover:bg-white">Explore the platform</a>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-xs font-medium text-[var(--muted)]">
            <span className="inline-flex items-center gap-2"><span className="text-emerald-600">✓</span> English · हिन्दी · ଓଡ଼ିଆ</span>
            <span className="inline-flex items-center gap-2"><span className="text-emerald-600">✓</span> Web and mobile friendly</span>
            <span className="inline-flex items-center gap-2"><span className="text-emerald-600">✓</span> Institute-issued access</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-violet-200/60 via-white/20 to-teal-100/60 blur-2xl" />
          <div className="relative rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-[0_32px_100px_-45px_rgba(48,43,105,0.45)] backdrop-blur-xl sm:p-7">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-5">
              <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-violet-100 text-lg text-violet-700">✦</span><div><p className="text-sm font-bold">Your learning space</p><p className="mt-0.5 text-xs text-[var(--muted)]">A clearer path through your studies</p></div></div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Connected learning</span>
            </div>
            <div className="mt-6 rounded-2xl bg-[#17172d] p-5 text-white sm:p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-200">AI Teacher</p>
              <p className="mt-3 text-xl font-semibold leading-snug">Big questions deserve clear explanations.</p>
              <p className="mt-2 text-sm leading-6 text-indigo-100/75">Ask in the language you are comfortable with and work through a concept one step at a time.</p>
              <div className="mt-5 flex flex-wrap gap-2"><span className="rounded-lg bg-white/10 px-3 py-2 text-xs">English</span><span className="rounded-lg bg-white/10 px-3 py-2 text-xs">हिन्दी</span><span className="rounded-lg bg-white/10 px-3 py-2 text-xs">ଓଡ଼ିଆ</span></div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[var(--border)] bg-white p-4"><span className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700">▤</span><p className="mt-3 text-sm font-semibold">Study materials</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Notes shared by your teacher</p></div>
              <div className="rounded-2xl border border-[var(--border)] bg-white p-4"><span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700">✓</span><p className="mt-3 text-sm font-semibold">Practice</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Quizzes and personal progress</p></div>
            </div>
            <p className="mt-4 text-center text-[10px] leading-5 text-[var(--muted)]">Illustrative product preview. Available tools depend on your institute&apos;s setup and access.</p>
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-8 border-y border-[var(--border)] bg-white/70">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-700">One connected platform</p><h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Everything has a place in the learning journey.</h2><p className="mt-4 text-sm leading-7 text-[var(--muted)] sm:text-base">Purpose-built spaces help each person focus on what they need to do.</p></div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => <article key={feature.title} className="group rounded-2xl border border-[var(--border)] bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-900/[0.05]"><span className="grid size-11 place-items-center rounded-2xl bg-violet-50 text-lg font-semibold text-violet-700 transition group-hover:bg-violet-100">{feature.icon}</span><h3 className="mt-5 text-base font-bold">{feature.title}</h3><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{feature.text}</p></article>)}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-8 mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:px-10 lg:py-24">
        <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-700">Designed for every role</p><h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">The right tools for the right people.</h2><p className="mt-4 text-sm leading-7 text-[var(--muted)]">Every account is connected to an institute and receives access according to its assigned role. There is no public self-registration.</p><Link href="/login" className="mt-7 inline-flex rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white">Continue to sign in →</Link></div>
        <div className="space-y-3">{roles.map((role,index)=><article key={role.label} className="flex gap-4 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-sm font-bold text-violet-700">0{index+1}</span><div><h3 className="font-bold">{role.label}</h3><p className="mt-1 text-sm leading-6 text-[var(--muted)]">{role.detail}</p></div></article>)}</div>
      </section>

      <section id="privacy" className="scroll-mt-8 bg-[#17172d] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-center lg:px-10">
          <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-200">Privacy and trust</p><h2 className="mt-3 max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl">A more thoughtful way to bring AI into learning.</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100/75">Student access is institute-issued. AI tutoring requires a privacy notice and consent. Private chat is designed for the student, and voice input is optional on supported browsers. Institutes should complete their privacy, consent and support checks before inviting real learners. <Link href="/privacy" className="font-semibold text-violet-200 underline underline-offset-4">Read the privacy and data information.</Link></p></div>
          <Link href="/login" className="inline-flex w-fit rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#25234a] transition hover:bg-violet-50">Institute sign in →</Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <div className="flex items-center gap-2"><span className="grid size-7 place-items-center rounded-lg bg-[var(--accent)] text-xs font-bold text-white">A</span><span className="font-semibold text-[var(--foreground)]">AI Study Mate</span><span>© {new Date().getFullYear()}</span></div>
        <div className="flex flex-wrap items-center gap-4"><Link href="/privacy" className="font-semibold text-[var(--foreground)] hover:text-violet-700">Privacy information</Link><p>Learn with clarity. Practise with purpose.</p></div>
      </footer>
    </main>
  );
}
