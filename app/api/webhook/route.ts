import { NextResponse } from 'next/server';

import { embedIssue, embedQuery } from '@/lib/embeddings';
import { getPRDiff, postReviewComments, postSummaryComment } from '@/lib/github';
import { reviewCode } from '@/lib/gemini';
import { securityScan } from '@/lib/security';
import { findSimilarIssues, saveIssue, saveReview } from '@/lib/supabase';
import type { FileDiff, ReviewIssue } from '@/lib/types';
import { verifyWebhookSignature } from '@/lib/verify';

export const runtime = 'nodejs';

const SENSITIVE_FILES = [
  'auth',
  'login',
  'password',
  'secret',
  'token',
  'jwt',
  'crypto',
  'encrypt',
  'api',
  'middleware',
  'session',
  'oauth'
];

interface GitHubWebhookPayload {
  action?: string;
  repository?: {
    name?: string;
    owner?: {
      login?: string;
    };
  };
  pull_request?: {
    number?: number;
    title?: string;
    user?: {
      login?: string;
    };
    head?: {
      sha?: string;
    };
  };
}

function buildQueryText(files: FileDiff[]): string {
  return files
    .map((file) => `Security and code quality issues in ${file.filename}`)
    .join('. ');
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
    const rawBody = await request.text();
    const signature = request.headers.get('x-hub-signature-256') ?? '';
    const event = request.headers.get('x-github-event') ?? '';
    const secret = process.env.GITHUB_WEBHOOK_SECRET ?? '';

    if (!verifyWebhookSignature(secret, rawBody, signature)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    if (event !== 'pull_request') {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const payload = JSON.parse(rawBody) as GitHubWebhookPayload;
    if (payload.action !== 'opened' && payload.action !== 'synchronize') {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // ✅ Return 200 immediately — GitHub won't timeout
    // Process everything in background
    void processReview(payload).catch(err => 
      console.error('Review processing failed:', err)
    );

    return NextResponse.json({ received: true }, { status: 200 });

  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ received: true }, { status: 200 });
  }
}

async function processReview(payload: GitHubWebhookPayload): Promise<void> {
  try {
    const owner = payload.repository?.owner?.login;
    const repo = payload.repository?.name;
    const pullNumber = payload.pull_request?.number;
    const commitSha = payload.pull_request?.head?.sha;
    const prTitle = payload.pull_request?.title ?? 'Untitled PR';
    const author = payload.pull_request?.user?.login ?? 'unknown';

    if (!owner || !repo || !pullNumber || !commitSha) {
        return;
      }

      const diffs = await getPRDiff(owner, repo, pullNumber);
      if (diffs.length === 0) {
        return;
      }

      const repoFull = `${owner}/${repo}`;
      const isSecuritySensitive = diffs.some((diff) =>
        SENSITIVE_FILES.some((keyword) => diff.filename.toLowerCase().includes(keyword))
      );

      const result = await reviewCode(diffs, []);
      let allIssues = [...result.issues];
      let securityScanned = false;

      if (isSecuritySensitive) {
        try {
          const securityResult = await securityScan(diffs);
          securityScanned = true;
          const newSecurityIssues = securityResult.issues.filter(
            (secIssue) => !allIssues.some((existing) => existing.file === secIssue.file && existing.line === secIssue.line)
          );
          allIssues = [...allIssues, ...newSecurityIssues];
          console.log('Security scan found:', securityResult.issues.length, 'additional issues');
        } catch (scanError) {
          console.error('Security scan failed:', scanError);
        }
      }

      const issuesWithMemory = await Promise.all(
        allIssues.map(async (issue) => {
          const vec = await embedQuery(issue.message);
          const similar = await findSimilarIssues(vec, repoFull, 0.55, 3);
          return { issue, similar };
        })
      );

      const enrichedIssues = issuesWithMemory.map(({ issue, similar }) => {
        if (similar.length === 0) return issue;

        const top = similar[0];
        const memoryNote = `\n\n🔁 **Recurring pattern** — your team has seen this before.\nPreviously in: \`${top.file}\` (PR #${top.prNumber}) — ${Math.round(top.similarity * 100)}% match.\n**Fix that worked:** ${top.suggestion}`;

        return {
          ...issue,
          suggestion: '',
          message: issue.message + memoryNote
        };
      });

      await postReviewComments(owner, repo, pullNumber, commitSha, enrichedIssues);
      await postSummaryComment(owner, repo, pullNumber, result.summary, securityScanned);

      void saveToMemory(repoFull, pullNumber, prTitle, author, allIssues).catch((err) => {
        console.error('Memory save failed:', err);
      });

      console.log('Memory matches:', issuesWithMemory.map(i => ({
        issue: i.issue.message.slice(0, 50),
        matches: i.similar.length
      })));

  } catch (error) {
    console.error('Webhook review failed:', error);
  }
}

