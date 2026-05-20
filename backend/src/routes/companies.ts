import { Router, Request, Response } from 'express';
import { getAllCompanies, insertCompany, updateCompany } from '../db';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const companies = await getAllCompanies();
    res.json(companies);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const { firm_name, address, requirements } = req.body as {
    firm_name: string;
    address: string;
    requirements: string;
  };

  if (!firm_name) {
    res.status(400).json({ error: 'firm_name is required' });
    return;
  }

  try {
    const company = await insertCompany(firm_name, address || '', requirements || '');
    res.status(201).json(company);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

router.patch('/:id', async (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const { requirements } = req.body as { requirements: string };

  try {
    const company = await updateCompany(id, requirements || '');
    if (!company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }
    res.json(company);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
});

export default router;
