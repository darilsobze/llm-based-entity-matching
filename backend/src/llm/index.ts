import { matchWithOpenAI } from './openai';
import { matchWithOllama } from './ollama';
import { matchWithHybrid } from './hybrid';

export type LLMProvider = 'openai' | 'ollama' | 'hybrid';

export interface MatchResult {
  id: number;
  score: number;
  reason: string;
  firm_name: string;
  address: string;
}

export async function runMatching(
  provider: LLMProvider,
  inputName: string,
  inputAddress: string,
  candidates: { id: number; firm_name: string; address: string }[],
  embeddingModel?: string
): Promise<{ results: MatchResult[]; durationMs: number }> {
  const start = Date.now();

  const normalised = candidates.map((c) => ({ id: c.id, name: c.firm_name, address: c.address }));

  let raw: { id: number; score: number; reason: string }[];
  if (provider === 'openai') {
    raw = await matchWithOpenAI(inputName, inputAddress, normalised);
  } else if (provider === 'hybrid') {
    const model = embeddingModel || 'nomic-embed-text';
    raw = await matchWithHybrid(inputName, inputAddress, normalised, model);
  } else {
    raw = await matchWithOllama(inputName, inputAddress, normalised);
  }

  const durationMs = Date.now() - start;

  const results: MatchResult[] = raw
    .slice(0, 3)
    .map((r) => {
      const candidate = candidates.find((c) => c.id === r.id);
      return {
        id: r.id,
        score: r.score,
        reason: r.reason,
        firm_name: candidate?.firm_name || '',
        address: candidate?.address || '',
      };
    })
    .filter((r) => r.firm_name);

  return { results, durationMs };
}
