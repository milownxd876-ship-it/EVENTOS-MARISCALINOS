import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

function parsePoolMax() {
  const raw = process.env.PGPOOL_MAX;
  const n = Number.parseInt(raw ?? '10', 10);
  return Number.isFinite(n) && n > 0 ? n : 10;
}

function parseSsl() {
  const url = process.env.DATABASE_URL ?? '';
  const forced = process.env.DATABASE_SSL;
  if (forced != null && forced !== '') {
    const v = forced.trim().toLowerCase();
    if (v === 'true' || v === '1') return { rejectUnauthorized: false };
    if (v === 'false' || v === '0') return false;
  }
  if (url.includes('sslmode=require')) return { rejectUnauthorized: false };
  return false;
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: parseSsl(),
  max: parsePoolMax(),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de PostgreSQL:', err.message);
});

export async function query(text, params) {
  return pool.query(text, params);
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch {}
    throw err;
  } finally {
    client.release();
  }
}

export async function checkHealth() {
  const { rows } = await pool.query('SELECT 1 AS ok');
  return rows[0]?.ok === 1;
}

export async function closePool() {
  await pool.end();
}

export default pool;
