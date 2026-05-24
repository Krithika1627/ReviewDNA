"use client";

import { useEffect, useState } from 'react';

interface SimilarIssue {
  id: string;
  repo: string;
  prNumber: number;
  file: string;
  severity: string;
  type: string;
  message: string;
  suggestion: string;
  similarity: number;
}

interface PatternBadgeProps {
  message: string;
  repo: string;
}

export default function PatternBadge({ message, repo }: PatternBadgeProps) {
  const [similar, setSimilar] = useState<SimilarIssue[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;

    if (!message?.trim()) {
      setSimilar([]);
      return () => {
        active = false;
      };
    }

    const fetchSimilar = async () => {
      try {
        const response = await fetch(
          `/api/similar?message=${encodeURIComponent(message)}&repo=${encodeURIComponent(repo)}`
        );
        if (!response.ok) {
          return;
        }
        const data = (await response.json()) as { similar?: SimilarIssue[] };
        if (active) {
          setSimilar(data.similar ?? []);
        }
      } catch (error) {
        if (active) {
          setSimilar([]);
        }
      }
    };

    fetchSimilar();

    return () => {
      active = false;
    };
  }, [message, repo]);

  if (similar.length === 0) {
    return null;
  }

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700"
      >
        🔁 Seen {similar.length}x before
      </button>
      {open && (
        <div className="absolute left-0 top-7 z-10 w-72 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Previously seen in:</p>
          <div className="mt-2 space-y-2">
            {similar.map((issue) => (
              <div key={issue.id} className="text-slate-700">
                <span className="font-semibold text-slate-900">PR #{issue.prNumber}</span> in {issue.file} —{' '}
                {Math.round(issue.similarity * 100)}% match
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
