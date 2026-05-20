import OpenAI from 'openai';

let _client: OpenAI | null = null;
function getClient() {
  if (!_client) _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _client;
}

export async function matchWithOpenAI(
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

  const response = await getClient().chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0,
    response_format: { type: 'json_object' },
  });

  const text = response.choices[0].message.content || '{"matches":[]}';
  const parsed = JSON.parse(text);
  return Array.isArray(parsed) ? parsed : (parsed.matches || []);
}
