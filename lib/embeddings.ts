import type { ReviewIssue } from './types';

const BASE_URL = 'https://integrate.api.nvidia.com/v1';
const MODEL = 'nvidia/nv-embedqa-e5-v5';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestEmbedding(text: string, inputType: 'passage' | 'query'): Promise<Response> {
  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) {
    throw new Error('NVIDIA_NIM_API_KEY is not set.');
  }

  return fetch(`${BASE_URL}/embeddings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: MODEL,
      input: [text],
      input_type: inputType,
      encoding_format: 'float'
    })
  });
}

export async function embedText(text: string, inputType: 'passage' | 'query'): Promise<number[]> {
  if (!text.trim()) {
    throw new Error('Embedding input text is empty.');
  }

  let response = await requestEmbedding(text, inputType);
  if (response.status === 429) {
    await sleep(200);
    response = await requestEmbedding(text, inputType);
  }

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`NVIDIA NIM embeddings failed (${response.status}): ${errorBody}`);
  }

  const payload = (await response.json()) as {
    data?: Array<{ embedding: number[] }>;
  };

  const embedding = payload.data?.[0]?.embedding;
  if (!embedding) {
    throw new Error('NVIDIA NIM embeddings response missing vector.');
  }

  return embedding;
}

export async function embedIssue(issue: ReviewIssue): Promise<number[] | null> {
  if (!issue.message?.trim()) {
    return null;
  }

  const suggestion = issue.suggestion?.trim() ? ` Suggestion: ${issue.suggestion}` : '';
  const text = `${issue.type} in ${issue.file}: ${issue.message}.${suggestion}`;
  return embedText(text, 'passage');
}

export async function embedQuery(text: string): Promise<number[]> {
  return embedText(text, 'query');
}
