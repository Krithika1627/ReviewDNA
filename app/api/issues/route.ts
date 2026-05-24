import { NextResponse } from 'next/server';

import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';

interface IssueRow {
  file: string;
  line: number | null;
  severity: string;
  type: string;
  message: string;
  suggestion: string | null;
}

const severityOrder: Record<string, number> = {
  critical: 0,
  warning: 1,
  info: 2
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get('reviewId');

    if (!reviewId) {
      return NextResponse.json({ error: 'reviewId is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('issues')
      .select('file, line, severity, type, message, suggestion')
      .eq('review_id', reviewId);

    if (error) {
      throw new Error(error.message);
    }

    const issues = (data as IssueRow[] | null | undefined) ?? [];
    const mapped = issues.map((issue) => ({
      file: issue.file,
      line: issue.line ?? 1,
      severity: issue.severity,
      type: issue.type,
      message: issue.message,
      suggestion: issue.suggestion ?? ''
    }));

    mapped.sort((a, b) => (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9));

    return NextResponse.json({ issues: mapped }, { status: 200 });
  } catch (error) {
    console.error('Failed to fetch issues:', error);
    return NextResponse.json({ error: 'Failed to fetch issues' }, { status: 500 });
  }
}
