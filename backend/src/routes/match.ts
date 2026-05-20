import { Router, Request, Response } from 'express';
import { getCompanyNames } from '../db';
import { runMatching, LLMProvider } from '../llm';
import { getOllamaModels } from '../llm/ollama';
import { SUPPORTED_EMBEDDING_MODELS, HybridModelInfo } from '../llm/hybrid';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  const { name, address, provider, embeddingModel } = req.body as {
    name: string;
    address?: string;
    provider: LLMProvider;
    embeddingModel?: string;
  };

  if (!name || !provider) {
    res.status(400).json({ error: 'name and provider are required' });
    return;
  }

  try {
    const candidates = await getCompanyNames();
    if (candidates.length === 0) {
      res.json({ results: [], durationMs: 0, message: 'No companies in DB yet.' });
      return;
    }

    const { results, durationMs } = await runMatching(
      provider,
      name,
      address || '',
      candidates,
      embeddingModel
    );

    res.json({ results, durationMs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

router.get('/ollama-models', async (_req: Request, res: Response) => {
  const models = await getOllamaModels();
  res.json({ models });
});

router.get('/hybrid-models', async (_req: Request, res: Response) => {
  const installedModels = await getOllamaModels();
  const models: HybridModelInfo[] = SUPPORTED_EMBEDDING_MODELS.map((m) => ({
    ...m,
    available: installedModels.some(
      (installed) => installed === m.id || installed.startsWith(m.id + ':')
    ),
  }));
  res.json({ models });
});

export default router;
