const BASE = '/api';

export interface MatchResult {
  id: number;
  score: number;
  reason: string;
  firm_name: string;
  address: string;
}

export interface Company {
  id: number;
  firm_name: string;
  address: string;
  requirements: string;
  created_at: string;
  updated_at: string;
}

export interface HybridModel {
  id: string;
  size: string;
  description: string;
  available: boolean;
}

export async function fetchMatch(
  name: string,
  address: string,
  provider: string,
  embeddingModel?: string
): Promise<{ results: MatchResult[]; durationMs: number }> {
  const res = await fetch(`${BASE}/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, address, provider, embeddingModel }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchCompanies(): Promise<Company[]> {
  const res = await fetch(`${BASE}/companies`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function createCompany(
  firm_name: string,
  address: string,
  requirements: string
): Promise<Company> {
  const res = await fetch(`${BASE}/companies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firm_name, address, requirements }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function patchCompany(id: number, requirements: string): Promise<Company> {
  const res = await fetch(`${BASE}/companies/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requirements }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchOllamaModels(): Promise<string[]> {
  const res = await fetch(`${BASE}/match/ollama-models`);
  if (!res.ok) return [];
  const data: { models: string[] } = await res.json();
  return data.models;
}

export const FALLBACK_HYBRID_MODELS: HybridModel[] = [
  { id: 'nomic-embed-text',  size: '274 MB', description: 'Fast, general purpose',  available: false },
  { id: 'mxbai-embed-large', size: '670 MB', description: 'High quality, larger',   available: false },
  { id: 'all-minilm',        size:  '46 MB', description: 'Fastest, smallest',      available: false },
  { id: 'bge-m3',            size: '1.2 GB', description: 'Multilingual (DE/EN)',   available: false },
];

export async function fetchHybridModels(): Promise<HybridModel[]> {
  try {
    const res = await fetch(`${BASE}/match/hybrid-models`);
    if (!res.ok) return FALLBACK_HYBRID_MODELS;
    const data: { models: HybridModel[] } = await res.json();
    return data.models.length > 0 ? data.models : FALLBACK_HYBRID_MODELS;
  } catch {
    return FALLBACK_HYBRID_MODELS;
  }
}
