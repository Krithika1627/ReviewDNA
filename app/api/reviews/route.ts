import { NextResponse } from 'next/server';

import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface IssueRow {
  severity: string | null;
}

interface ReviewRow {
  id: string;
  repo: string;
  pr_number: number;
  pr_title: string | null;
  author: string | null;
  created_at: string;
  issues?: IssueRow[];
}

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('id, repo, pr_number, pr_title, author, created_at, issues(severity)')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      throw new Error(error.message);
    }

    const reviews = (data as ReviewRow[] | null | undefined)?.map((review) => {
      const issues = review.issues ?? [];
      let critical = 0;
      let warning = 0;
      let info = 0;

      for (const issue of issues) {
        if (issue.severity === 'critical') {
          critical += 1;
        } else if (issue.severity === 'warning') {
          warning += 1;
        } else if (issue.severity === 'info') {
          info += 1;
        }
      }

      return {
        id: review.id,
        repo: review.repo,
        prNumber: review.pr_number,
        prTitle: review.pr_title ?? 'Untitled PR',
        author: review.author ?? 'unknown',
        createdAt: review.created_at,
        totalIssues: critical + warning + info,
        critical,
        warning,
        info
      };
    });

    return NextResponse.json({ reviews: reviews ?? [] }, { status: 200 });
  } catch (error) {
    console.error('Failed to fetch reviews:', error);
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}
