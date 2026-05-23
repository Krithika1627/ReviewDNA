import { Octokit } from '@octokit/rest';
import { NextResponse } from 'next/server';

import { embedIssue, embedQuery } from '@/lib/embeddings';
import { getPRDiff } from '@/lib/github';
import { runReviewPipeline } from '@/lib/review';
import { findSimilarIssues, saveIssue, saveReview } from '@/lib/supabase';
import type { FileDiff, ReviewIssue } from '@/lib/types';

export const runtime = 'nodejs';

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN
});

interface ManualReviewRequest {
  owner?: string;
  repo?: string;
  pullNumber?: number;
}

function buildQueryText(files: FileDiff[]): string {
  return files
    .map((file) => {
      const patchLines = file.patch
        .split('\n')
        .filter((line) => line.startsWith('+') || line.startsWith('-'))
        .slice(0, 40)
        .join('\n');

      return `File: ${file.filename}\nPatch summary:\n${patchLines}`;
    })
    .join('\n\n');
}

async function saveToMemory(
  repoFull: string,
  pullNumber: number,
  prTitle: string,
  author: string,
  issues: ReviewIssue[]
): Promise<void> {
  const reviewId = await saveReview({
    repo: repoFull,
    prNumber: pullNumber,
    prTitle,
    author
  });

  if (issues.length === 0) {
    return;
  }

  await Promise.all(
    issues.map(async (issue) => {
      if (!issue.message?.trim()) {
        return;
      }

      const embedding = await embedIssue(issue);
      if (!embedding) {
        return;
      }

      await saveIssue({
        reviewId,
        repo: repoFull,
        prNumber: pullNumber,
        issue,
        embedding
      });
    })
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ManualReviewRequest;
    const owner = body.owner;
    const repo = body.repo;
    const pullNumber = body.pullNumber;

    if (!owner || !repo || !pullNumber) {
      return NextResponse.json({ error: 'owner, repo, and pullNumber are required' }, { status: 400 });
    }

    const pullRequest = await octokit.pulls.get({
      owner,
      repo,
      pull_number: pullNumber
    });

    const commitSha = pullRequest.data.head.sha;
    const prTitle = pullRequest.data.title ?? 'Untitled PR';
    const author = pullRequest.data.user?.login ?? 'unknown';

    const diffs = await getPRDiff(owner, repo, pullNumber);
    if (diffs.length === 0) {
      return NextResponse.json({ issues: [], summary: { critical: 0, warning: 0, info: 0, overall: 'No reviewable diff files were found in this pull request.' } }, { status: 200 });
    }

    const repoFull = `${owner}/${repo}`;
    let pastPatterns = [] as Awaited<ReturnType<typeof findSimilarIssues>>;
    try {
      const queryEmbedding = await embedQuery(buildQueryText(diffs));
      pastPatterns = await findSimilarIssues(queryEmbedding, repoFull, 0.82, 5);
    } catch (memoryError) {
      console.error('Team memory lookup failed:', memoryError);
    }

    const result = await runReviewPipeline({
      owner,
      repo,
      pullNumber,
      commitSha,
      diffs,
      pastPatterns
    });

    void saveToMemory(repoFull, pullNumber, prTitle, author, result.issues).catch((memoryError) => {
      console.error('Memory save failed:', memoryError);
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Manual review failed:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Unexpected error while running review'
      },
      { status: 500 }
    );
  }
}
