import { GoogleGenerativeAI } from '@google/generative-ai';

import type { FileDiff, ReviewResult } from './types';

const SECURITY_PROMPT = `You are a security engineer performing an OWASP Top 10 audit.
Analyze this pull request diff for security vulnerabilities only.
Focus exclusively on:
1. A01 Broken Access Control - missing auth checks, privilege escalation
2. A02 Cryptographic Failures - weak algorithms, hardcoded secrets,
   unencrypted sensitive data
3. A03 Injection - SQL injection, XSS, command injection, SSTI
4. A05 Security Misconfiguration - debug mode on, default credentials,
   unnecessary features enabled
5. A07 Auth Failures - weak passwords allowed, missing rate limiting,
   insecure session management
6. A09 Logging Failures - sensitive data logged, missing audit trails

Return ONLY valid JSON with this exact structure, no markdown fences:
{
  "issues": [
    {
      "file": "path/to/file.ts",
      "line": 1,
      "severity": "critical" | "warning" | "info",
      "type": "security",
      "message": "Specific vulnerability description referencing the OWASP category",
      "suggestion": "Exact remediation steps"
    }
  ],
  "summary": {
    "critical": 0,
    "warning": 0,
    "info": 0,
    "overall": "Security assessment summary"
  }
}

Only report genuine security vulnerabilities. Do not report style or
quality issues. If no vulnerabilities found, return empty issues array.`;

function stripCodeFences(responseText: string): string {
  const trimmed = responseText.trim();
  if (!trimmed.startsWith('```')) {
    return trimmed;
  }

  return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
}

function extractJsonObject(responseText: string): string {
  const strippedText = stripCodeFences(responseText);
  const startIndex = strippedText.indexOf('{');
  const endIndex = strippedText.lastIndexOf('}');

  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    throw new Error('Security scan response did not contain valid JSON.');
  }

  return strippedText.slice(startIndex, endIndex + 1);
}

function normalizeReviewResult(parsed: Partial<ReviewResult>): ReviewResult {
  const issues = Array.isArray(parsed.issues) ? parsed.issues : [];
  const summary = parsed.summary ?? {
    critical: 0,
    warning: 0,
    info: 0,
    overall: 'No security summary was returned by the model.'
  };

  return {
    issues,
    summary: {
      critical: Number(summary.critical ?? 0),
      warning: Number(summary.warning ?? 0),
      info: Number(summary.info ?? 0),
      overall: String(summary.overall ?? 'No security summary was returned by the model.')
    }
  };
}

function buildSecurityPrompt(files: FileDiff[]): string {
  const fileSections = files
    .map(
      (file) => `File: ${file.filename}\nAdditions: ${file.additions}\nDeletions: ${file.deletions}\nPatch:\n${file.patch}`
    )
    .join('\n\n---\n\n');

  return `${SECURITY_PROMPT}\n\nPull request diff:\n\n${fileSections}`;
}

export async function securityScan(files: FileDiff[]): Promise<ReviewResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set.');
  }

  const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({
    model: 'gemini-2.5-flash'
  });

  const response = await model.generateContent(buildSecurityPrompt(files));
  const responseText = response.response.text();
  const parsed = JSON.parse(extractJsonObject(responseText)) as Partial<ReviewResult>;

  return normalizeReviewResult(parsed);
}
