const BASE_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
const MODEL = process.env.OLLAMA_MODEL || 'gemma4:e2b';

export async function matchWithOllama(
  inputName: string,
  inputAddress: string,
  candidates: { id: number; name: string; address: string }[]
): Promise<{ id: number; score: number; reason: string }[]> {
  if (candidates.length === 0) return [];

  const candidateList = candidates
    .map((c, i) => `${i + 1}. ID:${c.id} | Name: "${c.name}" | Address: "${c.address || 'N/A'}"`)
    .join('\n');

  const prompt = `You are an entity matching expert. Determine which database companies match the user input.

User Input:
- Company Name: "${inputName}"
- Address: "${inputAddress || 'not provided'}"

Database Candidates:
${candidateList}

Return a JSON array of matches with scores 0-100 (100=perfect match). Include only candidates with score >= 30.
Format: [{"id": <id>, "score": <0-100>, "reason": "<brief reason>"}]
Order by score descending. Return max 3. Return ONLY the JSON array, no other text.`;

  const response = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      options: { temperature: 0 },
    }),
  });

  if (!response.ok) throw new Error(`Ollama error: ${response.statusText}`);
  const data = await response.json() as { message: { content: string } };
  const text = data.message.content.trim();

  // Extract JSON array from response
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return [];
  return JSON.parse(match[0]);
}

export async function getOllamaModels(): Promise<string[]> {
  try {
    const res = await fetch(`${BASE_URL}/api/tags`);
    if (!res.ok) return [];
    const data = await res.json() as { models: { name: string }[] };
    return data.models.map((m) => m.name);
  } catch {
    return [];
  }
}
