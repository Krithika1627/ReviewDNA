import { NextResponse } from 'next/server';

import { embedQuery } from '@/lib/embeddings';
import { findSimilarIssues } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const message = searchParams.get('message');
    const repo = searchParams.get('repo');

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'message is required' }, { status: 400 });
    }

    const embedding = await embedQuery(message);
    const similar = await findSimilarIssues(embedding, repo && repo.trim() ? repo : null, 0.55, 5);

    return NextResponse.json({ similar }, { status: 200 });
  } catch (error) {
    console.error('Failed to fetch similar issues:', error);
    return NextResponse.json({ error: 'Failed to fetch similar issues' }, { status: 500 });
  }
}
