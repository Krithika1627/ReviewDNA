import { createClient } from '@supabase/supabase-js';

import type { ReviewIssue, SimilarIssue } from './types';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY must be set.');
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false
  }
});

interface SaveReviewInput {
  repo: string;
  prNumber: number;
  prTitle: string;
  author: string;
}

interface SaveIssueInput {
  reviewId: string;
  repo: string;
  prNumber: number;
  issue: ReviewIssue;
  embedding: number[];
}

interface SupabaseSimilarIssue {
  id: string;
  repo: string;
  pr_number: number;
  file: string;
  severity: string;
  type: string;
  message: string;
  suggestion: string;
  similarity: number;
}

export async function saveReview(data: SaveReviewInput): Promise<string> {
  const { data: insertData, error } = await supabase
    .from('reviews')
    .insert({
      repo: data.repo,
      pr_number: data.prNumber,
      pr_title: data.prTitle,
      author: data.author
    })
    .select('id')
    .single();

  if (error || !insertData?.id) {
    throw new Error(error?.message ?? 'Failed to save review.');
  }

  return insertData.id as string;
}

export async function saveIssue(data: SaveIssueInput): Promise<void> {
  const { issue } = data;
  if (!issue.message?.trim()) {
    return;
  }

  const { error } = await supabase.from('issues').insert({
    review_id: data.reviewId,
    repo: data.repo,
    pr_number: data.prNumber,
    file: issue.file,
    line: issue.line,
    severity: issue.severity,
    type: issue.type,
    message: issue.message,
    suggestion: issue.suggestion,
    embedding: data.embedding
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function findSimilarIssues(
  embedding: number[],
  repo: string | null,
  threshold = 0.55,
  limit = 5
): Promise<SimilarIssue[]> {
  const { data, error } = await supabase.rpc('find_similar_issues', {
    query_embedding: embedding,
    match_threshold: threshold,
    match_count: limit,
    filter_repo: repo
  });

  if (error) {
    throw new Error(error.message);
  }

  const results = (data ?? []) as SupabaseSimilarIssue[];
  return results.map((item) => ({
    id: item.id,
    repo: item.repo,
    prNumber: item.pr_number,
    file: item.file,
    severity: item.severity,
    type: item.type,
    message: item.message,
    suggestion: item.suggestion,
    similarity: item.similarity
  }));
}
