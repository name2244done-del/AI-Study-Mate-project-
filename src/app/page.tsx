import Link from "next/link";

const highlights = [
  { number: "01", title: "Learn in your language", description: "A multilingual learning experience designed for diverse classrooms." },
  { number: "02", title: "One place for learning", description: "A foundation for lessons, practice, study materials and progress." },
  { number: "03", title: "Built around institutes", description: "A secure institute-first platform with clear roles and permissions." }
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8 lg:px-10">
      <header className="flex items-center justify-between border-b border-[var(--border)] pb-5">
        <Link href="/" className="flex items-center gap-3" aria-label="AI Study Mate home">
          <span className="grid size-10 place-items-center rounded-2xl bg-[var(--accent)] text-lg font-bold text-white">A</span>
          <span className="text-base font-semibold tracking-tight">AI Study Mate</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-[var(--border)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--muted)] sm:inline-flex">Early development</span>
          <Link href="/login" className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90">Sign in</Link>
        </div>
      </header>

      <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
            <span className="size-1.5 rounded-full bg-violet-500" />A better way to learn
          </p>
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">Your learning journey, with an AI study companion.</h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[var(--muted)] sm:text-lg">A multilingual learning platform being built for students and educational institutes. Learn, practise and grow with the right support.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/login" className="rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90">Institute sign in</Link>
            <span className="text-sm text-[var(--muted)]">Built for learning. Designed for everyone.</span>
          </div>
        </div>

        <div className="rounded-[2rem] border border-[var(--border)] bg-white p-6 shadow-[0_24px_80px_-48px_rgba(36,43,76,0.35)] sm:p-8">
          <div className="flex items-center justify-between">
            <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">Learning space</p><h2 className="mt-2 text-xl font-semibold">A fresh start</h2></div>
            <span className="grid size-11 place-items-center rounded-2xl bg-violet-50 text-xl">✦</span>
          </div>
          <div className="mt-8 space-y-3">
            {["Ask and understand", "Explore your subjects", "Practise at your pace"].map((item, index) => (
              <div key={item} className="flex items-center gap-4 rounded-2xl bg-[var(--background)] p-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-xs font-semibold text-violet-700">0{index + 1}</span>
                <span className="text-sm font-medium">{item}</span>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs leading-5 text-[var(--muted)]">This is an initial application shell. Student accounts and learning features will be added in their planned development phases.</p>
        </div>
      </section>

      <section className="grid gap-4 border-t border-[var(--border)] py-8 sm:grid-cols-3">
        {highlights.map((item) => (
          <article key={item.number} className="rounded-2xl border border-[var(--border)] bg-white p-5">
            <p className="text-xs font-semibold text-violet-600">{item.number}</p>
            <h3 className="mt-3 text-base font-semibold">{item.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
          </article>
        ))}
      </section>

      <footer className="flex flex-col gap-2 border-t border-[var(--border)] py-5 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} AI Study Mate</span>
        <span>Learning starts with a good foundation.</span>
      </footer>
    </main>
  );
}
