"use client";

import { useState } from 'react';

import { ChevronDown, ChevronUp } from 'lucide-react';

import PatternBadge from '@/components/PatternBadge';
import { Card, CardContent } from '@/components/ui/card';
import { timeAgo } from '@/lib/utils';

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

interface IssueItem {
  file: string;
  line: number;
  severity: string;
  type: string;
  message: string;
  suggestion: string;
}

interface ReviewCardProps {
  review: ReviewSummary;
}

const severityDotClass = (severity: string): string => {
  switch (severity) {
    case 'critical':
      return 'bg-red-500';
    case 'warning':
      return 'bg-amber-400';
    case 'info':
      return 'bg-blue-400';
    default:
      return 'bg-slate-300';
  }
};

const severityLabelClass = (severity: string): string => {
  switch (severity) {
    case 'critical':
      return 'text-red-600';
    case 'warning':
      return 'text-amber-600';
    case 'info':
      return 'text-blue-600';
    default:
      return 'text-slate-500';
  }
};

const typeBadgeClass = (type: string): string => {
  switch (type) {
    case 'security':
      return 'bg-red-50 text-red-700';
    case 'bug':
      return 'bg-orange-50 text-orange-700';
    case 'performance':
      return 'bg-yellow-50 text-yellow-700';
    case 'quality':
      return 'bg-blue-50 text-blue-700';
    case 'style':
      return 'bg-slate-100 text-slate-600';
    default:
      return 'bg-slate-100 text-slate-600';
  }
};

export default function ReviewCard({ review }: ReviewCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [issues, setIssues] = useState<IssueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggle = async () => {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);
    if (issues.length > 0 || loading) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/issues?reviewId=${review.id}`);
      if (!response.ok) {
        throw new Error('Failed to load issues');
      }
      const data = (await response.json()) as { issues?: IssueItem[] };
      setIssues(data.issues ?? []);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Failed to load issues');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-slate-200 bg-white/95">
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              #{review.prNumber}
            </span>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-slate-500">{review.repo}</span>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {review.author?.[0]?.toUpperCase() ?? '?'}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="truncate text-lg font-semibold text-slate-900">{review.prTitle}</h3>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${severityDotClass('critical')}`} />
              <span className={`font-medium ${severityLabelClass('critical')}`}>{review.critical} Critical</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${severityDotClass('warning')}`} />
              <span className={`font-medium ${severityLabelClass('warning')}`}>{review.warning} Warning</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${severityDotClass('info')}`} />
              <span className={`font-medium ${severityLabelClass('info')}`}>{review.info} Info</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>{timeAgo(review.createdAt)}</span>
          <button
            type="button"
            onClick={handleToggle}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            {expanded ? 'Hide issues' : 'View issues'}
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {expanded && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500" />
                Loading issues...
              </div>
            )}
            {error && <p className="text-xs text-red-500">{error}</p>}
            {!loading && !error && issues.length === 0 && (
              <p className="text-xs text-slate-500">No issues recorded for this review.</p>
            )}
            {!loading && !error && issues.length > 0 && (
              <div className="space-y-3">
                {issues.map((issue, index) => (
                  <div key={`${issue.file}-${issue.line}-${index}`} className="flex items-start gap-3 text-sm">
                    <span className={`mt-1 h-2 w-2 rounded-full ${severityDotClass(issue.severity)}`} />
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${typeBadgeClass(
                        issue.type
                      )}`}
                    >
                      {issue.type}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-slate-700">
                        <span className="font-semibold text-slate-800">
                          {issue.file}:{issue.line ?? 1}
                        </span>{' '}
                        - {issue.message}
                      </p>
                      <div className="mt-2">
                        <PatternBadge message={issue.message} repo={review.repo} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
