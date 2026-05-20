import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './db';
import companiesRouter from './routes/companies';
import matchRouter from './routes/match';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/companies', companiesRouter);
app.use('/api/match', matchRouter);

app.get('/health', (_req, res) => res.json({ ok: true }));

initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('DB init failed:', err);
    process.exit(1);
  });
