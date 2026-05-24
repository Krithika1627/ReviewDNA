import Header from '@/components/Header';
import PatternsList from '@/components/PatternsList';
import ReviewCard from '@/components/ReviewCard';
import StatsBar from '@/components/StatsBar';
export const dynamic = 'force-dynamic';

interface ReviewSummary {
  id: string;
  repo: string;
  prNumber: number;
  prTitle: string;
  author: string;
  createdAt: string;
  totalIssues: number;
  critical: number;
  warning: number;
  info: number;
}

interface StatsResponse {
  totalReviews: number;
  totalIssues: number;
  criticalCount: number;
  recurringCount: number;
  topPatterns: Array<{
    type: string;
    severity: string;
    count: number;
    exampleMessage: string;
  }>;
}

interface ReviewsResponse {
  reviews: ReviewSummary[];
}

export default async function DashboardPage() {
  const base = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000';
  const [statsRes, reviewsRes] = await Promise.all([
    fetch(`${base}/api/stats`, { cache: 'no-store' }),
    fetch(`${base}/api/reviews`, { cache: 'no-store' })
  ]);

  if (!statsRes.ok || !reviewsRes.ok) {
    throw new Error('Failed to load dashboard data');
  }

  const stats = (await statsRes.json()) as StatsResponse;
  const reviewsPayload = (await reviewsRes.json()) as ReviewsResponse;
  const reviews = reviewsPayload.reviews ?? [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header />
      <main className="mx-auto w-full max-w-6xl px-6 py-10">
        <section className="rounded-3xl border border-slate-200 bg-white/90 p-8 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Team Dashboard</p>
          <h1 className="mt-4 text-3xl font-semibold text-slate-950 sm:text-4xl">Team Dashboard</h1>
          <p className="mt-3 text-base text-slate-600">
            Your repository's AI review history and recurring patterns.
          </p>
        </section>

        <section className="mt-8">
          <StatsBar
            totalReviews={stats.totalReviews}
            totalIssues={stats.totalIssues}
            criticalCount={stats.criticalCount}
            recurringCount={stats.recurringCount}
          />
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">Recent Reviews</h2>
              <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Latest 20</span>
            </div>
            <div className="mt-4 space-y-4">
              {reviews.length > 0 ? (
                reviews.map((review) => <ReviewCard key={review.id} review={review} />)
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/80 p-6 text-sm text-slate-500">
                  No reviews yet. Open a PR to get started.
                </div>
              )}
            </div>
          </div>
          <div className="lg:col-span-1">
            <h2 className="text-xl font-semibold text-slate-900">Top Patterns</h2>
            <p className="mt-1 text-sm text-slate-500">Most common issue types across your team.</p>
            <div className="mt-4">
              <PatternsList patterns={stats.topPatterns} />
            </div>
          </div>
        </section>

        <footer className="mt-12 text-center text-xs uppercase tracking-[0.3em] text-slate-400">
          Powered by Gemini + NVIDIA NIM
        </footer>
      </main>
    </div>
  );
}
