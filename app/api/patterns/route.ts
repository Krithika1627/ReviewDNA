import { NextResponse } from 'next/server';

import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';

interface PatternRow {
  type: string;
  severity: string;
  message: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const repo = searchParams.get('repo');

    let query = supabase.from('issues').select('type, severity, message').limit(5000);

    if (repo) {
      query = query.eq('repo', repo);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    const counts = new Map<string, { type: string; severity: string; message: string; count: number }>();

    for (const row of data ?? []) {
      const item = row as PatternRow;
      const key = `${item.type}::${item.severity}::${item.message}`;
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { ...item, count: 1 });
      }
    }

    const patterns = Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    return NextResponse.json(patterns, { status: 200 });
  } catch (error) {
    console.error('Pattern lookup failed:', error);
    return NextResponse.json({ error: 'Failed to fetch patterns' }, { status: 500 });
  }
}
