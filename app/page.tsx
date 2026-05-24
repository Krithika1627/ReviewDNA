import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white/90 p-12 text-center shadow-[0_24px_60px_rgba(15,23,42,0.12)] backdrop-blur">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">ReviewDNA</p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">ReviewDNA</h1>
        <p className="mt-4 text-lg text-slate-600">
          AI-powered code review that remembers your team's mistakes.
        </p>
        <div className="mt-8 space-y-3 text-left text-sm text-slate-700 sm:mx-auto sm:max-w-md">
          <div className="flex items-center gap-3">
            <span className="text-emerald-500">✓</span>
            <span>Instant AI review on every PR</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-emerald-500">✓</span>
            <span>Team memory - catches recurring patterns across PRs</span>
          </div>
        </div>
        <div className="mt-10">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-800"
          >
            View Dashboard →
          </Link>
        </div>
      </section>
    </main>
  );
}
