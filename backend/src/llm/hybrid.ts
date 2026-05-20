import { getEmbedding, cosineSimilarity } from './embeddings';
import { matchWithOllama } from './ollama';

export interface HybridModelInfo {
  id: string;
  size: string;
  description: string;
  available: boolean;
}

export const SUPPORTED_EMBEDDING_MODELS: Omit<HybridModelInfo, 'available'>[] = [
  { id: 'nomic-embed-text',  size: '274 MB', description: 'Fast, general purpose' },
  { id: 'mxbai-embed-large', size: '670 MB', description: 'High quality, larger' },
  { id: 'all-minilm',        size:  '46 MB', description: 'Fastest, smallest' },
  { id: 'bge-m3',            size: '1.2 GB', description: 'Multilingual (DE/EN)' },
];

// Normalised Levenshtein distance: 1 = identical, 0 = completely different
function levenshteinSim(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 1;
  const m = s.length, n = t.length;
  if (m === 0 || n === 0) return 0;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = s[i - 1] === t[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return 1 - dp[m][n] / Math.max(m, n);
}

// Ambiguous zone: call LLM only when top combined score is in this range
const AMBIGUOUS_LOW = 42;
const AMBIGUOUS_HIGH = 82;

export async function matchWithHybrid(
  inputName: string,
  inputAddress: string,
  candidates: { id: number; name: string; address: string }[],
  embeddingModel: string
): Promise<{ id: number; score: number; reason: string }[]> {
  if (candidates.length === 0) return [];

  // Stage 1 — Levenshtein fuzzy match on company name
  const fuzzyScores = candidates.map((c) => ({
    id: c.id,
    fuzzy: Math.round(levenshteinSim(inputName, c.name) * 100),
  }));

  // Stage 2 — Embedding cosine similarity (parallel fetch)
  const inputText = [inputName, inputAddress].filter(Boolean).join(' ');
  const candidateTexts = candidates.map((c) =>
    [c.name, c.address].filter(Boolean).join(' ')
  );

  const [inputEmb, ...candidateEmbs] = await Promise.all([
    getEmbedding(inputText, embeddingModel),
    ...candidateTexts.map((t) => getEmbedding(t, embeddingModel)),
  ]);

  // Combine: 35% fuzzy + 65% embedding
  const combined = candidates.map((c, i) => {
    const fuzzy = fuzzyScores.find((f) => f.id === c.id)!.fuzzy;
    const emb = Math.round(Math.max(0, cosineSimilarity(inputEmb, candidateEmbs[i])) * 100);
    const score = Math.round(fuzzy * 0.35 + emb * 0.65);
    return { id: c.id, score, fuzzy, emb };
  });

  combined.sort((a, b) => b.score - a.score);
  const top3 = combined.slice(0, 3).filter((r) => r.score >= 30);

  if (top3.length === 0) return [];

  const topScore = top3[0].score;

  // Stage 3 — LLM reranker for ambiguous cases only
  if (topScore >= AMBIGUOUS_LOW && topScore < AMBIGUOUS_HIGH) {
    const topCandidates = top3.map((r) => candidates.find((c) => c.id === r.id)!);
    try {
      const llmResults = await matchWithOllama(inputName, inputAddress, topCandidates);
      return top3.map((r) => {
        const llm = llmResults.find((l) => l.id === r.id);
        const llmScore = llm?.score ?? 0;
        const finalScore = llm
          ? Math.round(r.score * 0.4 + llmScore * 0.6)
          : r.score;
        return {
          id: r.id,
          score: finalScore,
          reason: `Fuzzy ${r.fuzzy}% · Emb ${r.emb}% · LLM ${llm ? `${llmScore}%` : 'skipped'} — ${llm?.reason ?? 'ambiguous'}`,
        };
      });
    } catch {
      // LLM unavailable — fall through to stage-2-only results
    }
  }

  return top3.map((r) => ({
    id: r.id,
    score: r.score,
    reason:
      r.fuzzy >= 75
        ? `Fuzzy ${r.fuzzy}% · Emb ${r.emb}% — strong name similarity`
        : r.emb >= 75
        ? `Fuzzy ${r.fuzzy}% · Emb ${r.emb}% — semantic match`
        : `Fuzzy ${r.fuzzy}% · Emb ${r.emb}%`,
  }));
}
