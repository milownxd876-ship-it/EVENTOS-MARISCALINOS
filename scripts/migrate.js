import 'dotenv/config';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from '../server/db.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const migrationsDir = join(root, 'db', 'migrations');

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    varchar(50) PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

function listVersions(suffix) {
  if (!existsSync(migrationsDir)) return [];
  return readdirSync(migrationsDir)
    .filter((f) => f.endsWith(suffix))
    .sort();
}

async function up() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    varchar(50) PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  const files = listVersions('.up.sql');
  for (const file of files) {
    const version = file.replace('.up.sql', '');
    const { rows } = await pool.query('SELECT 1 FROM schema_migrations WHERE version = $1', [version]);
    if (rows.length) {
      console.log(`skip ${version} (ya aplicado)`);
      continue;
    }
    const sql = readFileSync(join(migrationsDir, file), 'utf8');
    await withTransaction(async (client) => {
      await ensureMigrationsTable(client);
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
    });
    console.log(`applied ${version}`);
  }
  console.log('Migraciones completas.');
}

async function down() {
  const files = listVersions('.down.sql').reverse();
  for (const file of files) {
    const version = file.replace('.down.sql', '');
    const { rows } = await pool.query('SELECT 1 FROM schema_migrations WHERE version = $1', [version]);
    if (!rows.length) {
      console.log(`skip ${version} (no aplicado)`);
      continue;
    }
    const sql = readFileSync(join(migrationsDir, file), 'utf8');
    await withTransaction(async (client) => {
      await ensureMigrationsTable(client);
      await client.query(sql);
      await client.query('DELETE FROM schema_migrations WHERE version = $1', [version]);
    });
    console.log(`reverted ${version}`);
  }
  console.log('Rollback completado.');
}

const cmd = process.argv[2] ?? 'up';
if (cmd === 'up') await up();
else if (cmd === 'down') await down();
else {
  console.error('Uso: node scripts/migrate.js up|down');
  process.exitCode = 1;
}
await pool.end();
