import { NextResponse } from 'next/server';

import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface IssueRow {
  severity: string | null;
  type: string | null;
  message: string | null;
}

interface PatternSummary {
  type: string;
  severity: string;
  count: number;
  exampleMessage: string;
}

export async function GET() {
  try {
    const { count, error: countError } = await supabase.from('reviews').select('*', { count: 'exact', head: true });
    if (countError) {
      throw new Error(countError.message);
    }

    const { data: issuesData, error: issuesError } = await supabase
      .from('issues')
      .select('severity, type, message');

    if (issuesError) {
      throw new Error(issuesError.message);
    }

    const issues = (issuesData ?? []) as IssueRow[];
    let criticalCount = 0;
    const messageCounts = new Map<string, number>();
    const patternCounts = new Map<string, PatternSummary>();

    for (const issue of issues) {
      if (issue.severity === 'critical') {
        criticalCount += 1;
      }

      if (issue.message) {
        messageCounts.set(issue.message, (messageCounts.get(issue.message) ?? 0) + 1);
      }

      if (issue.type && issue.severity) {
        const key = `${issue.type}::${issue.severity}`;
        const existing = patternCounts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          patternCounts.set(key, {
            type: issue.type,
            severity: issue.severity,
            count: 1,
            exampleMessage: issue.message ?? ''
          });
        }
      }
    }

    const patternMap = new Map<string, number>();
    issues.forEach(issue => {
    const key = `${issue.type}-${issue.severity}`;
    patternMap.set(key, (patternMap.get(key) ?? 0) + 1);
    });
    const recurringCount = [...patternMap.values()]
    .filter(count => count > 1)
    .reduce((sum, count) => sum + count, 0); 

    const topPatterns = Array.from(patternCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((pattern) => ({
        ...pattern,
        exampleMessage: pattern.exampleMessage || 'No example recorded.'
      }));

    return NextResponse.json(
      {
        totalReviews: count ?? 0,
        totalIssues: issues.length,
        criticalCount,
        recurringCount,
        topPatterns
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Failed to fetch stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
