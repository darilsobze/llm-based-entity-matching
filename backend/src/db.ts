 import { Pool } from 'pg';

let _pool: Pool | null = null;

function getPool(): Pool {
  if (!_pool) _pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return _pool;
}

export async function initDb() {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS companies (
      id SERIAL PRIMARY KEY,
      firm_name VARCHAR(255) NOT NULL,
      address TEXT,
      requirements TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
}

export async function getAllCompanies() {
  const { rows } = await getPool().query(
    'SELECT * FROM companies ORDER BY updated_at DESC'
  );
  return rows;
}

export async function getCompanyNames(): Promise<{ id: number; firm_name: string; address: string }[]> {
  const { rows } = await getPool().query('SELECT id, firm_name, address FROM companies');
  return rows;
}

export async function insertCompany(firm_name: string, address: string, requirements: string) {
  const { rows } = await getPool().query(
    `INSERT INTO companies (firm_name, address, requirements)
     VALUES ($1, $2, $3) RETURNING *`,
    [firm_name, address, requirements]
  );
  return rows[0];
}

export async function updateCompany(id: number, requirements: string) {
  const today = new Date().toISOString().slice(0, 10);
  const note = `\n\n[New Note from ${today}]: ${requirements}`;
  const { rows } = await getPool().query(
    `UPDATE companies
     SET requirements = COALESCE(requirements, '') || $2,
         updated_at = NOW()
     WHERE id = $1 RETURNING *`,
    [id, note]
  );
  return rows[0];
}
