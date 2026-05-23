import dotenv from 'dotenv';

import type { ReviewIssue } from '../lib/types';

dotenv.config({ path: '.env.local' });

interface SeedEntry {
  prNumber: number;
  file: string;
  severity: ReviewIssue['severity'];
  type: ReviewIssue['type'];
  message: string;
  suggestion: string;
}

const repo = process.env.SEED_REPO ?? 'demo/reviewdna';
const author = 'seed-bot';

const seedIssues: SeedEntry[] = [
  {
    prNumber: 1,
    file: 'middleware/auth.js',
    severity: 'critical',
    type: 'security',
    message: 'Hardcoded JWT secret used as fallback. Never use static secrets in production.',
    suggestion: 'Require JWT secrets from environment variables and fail fast if missing.'
  },
  {
    prNumber: 2,
    file: 'utils/api.js',
    severity: 'critical',
    type: 'security',
    message: 'API key exposed in client-side code. Move to server-side environment variable.',
    suggestion: 'Proxy requests through a server-only handler and load the key from env vars.'
  },
  {
    prNumber: 3,
    file: 'controllers/user.js',
    severity: 'critical',
    type: 'bug',
    message: 'Missing null check before accessing user.id. Will throw TypeError if user is undefined.',
    suggestion: 'Add a guard clause before dereferencing user and return a 404 if absent.'
  },
  {
    prNumber: 4,
    file: 'services/orders.js',
    severity: 'warning',
    type: 'performance',
    message: 'N+1 query inside a loop. Fetch all records before the loop and filter in memory.',
    suggestion: 'Batch-load related records with a single query, then map them in memory.'
  },
  {
    prNumber: 5,
    file: 'routes/payment.js',
    severity: 'warning',
    type: 'quality',
    message: 'Unhandled promise rejection. Always add .catch() or use try/catch with async/await.',
    suggestion: 'Wrap the async handler in try/catch and log or return a safe error response.'
  },
  {
    prNumber: 6,
    file: 'routes/auth.js',
    severity: 'warning',
    type: 'security',
    message: 'No rate limiting on this endpoint. Vulnerable to brute force attacks.',
    suggestion: 'Add a per-IP rate limiter and lock out repeat offenders.'
  }
];

async function seed() {
  const [{ embedIssue }, { saveIssue, saveReview }] = await Promise.all([
    import('../lib/embeddings'),
    import('../lib/supabase')
  ]);

  console.log(`Seeding ${seedIssues.length} issues into ${repo}...`);

  for (const entry of seedIssues) {
    const reviewId = await saveReview({
      repo,
      prNumber: entry.prNumber,
      prTitle: `Seed PR #${entry.prNumber}`,
      author
    });

    const issue: ReviewIssue = {
      file: entry.file,
      line: 1,
      severity: entry.severity,
      type: entry.type,
      message: entry.message,
      suggestion: entry.suggestion
    };

    const embedding = await embedIssue(issue);
    if (!embedding) {
      console.warn(`Skipping issue for PR #${entry.prNumber} due to empty message.`);
      continue;
    }

    await saveIssue({
      reviewId,
      repo,
      prNumber: entry.prNumber,
      issue,
      embedding
    });

    console.log(`Seeded issue for PR #${entry.prNumber} (${entry.file})`);
  }

  console.log('Seeding complete.');
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
