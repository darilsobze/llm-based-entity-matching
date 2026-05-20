const BASE_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';

export async function getEmbedding(text: string, model: string): Promise<number[]> {
  const response = await fetch(`${BASE_URL}/api/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt: text }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Embedding failed (${response.status}): ${body}`);
  }
  const data = await response.json() as { embedding: number[] };
  return data.embedding;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
