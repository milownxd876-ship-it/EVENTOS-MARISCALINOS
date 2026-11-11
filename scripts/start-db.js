import 'dotenv/config';
import EmbeddedPostgres from 'embedded-postgres';
import { Client } from 'pg';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const databaseDir = join(process.cwd(), 'data', 'db');
mkdirSync(databaseDir, { recursive: true });

const url = new URL(process.env.DATABASE_URL);
const targetDb = url.pathname.replace(/^\//, '') || 'eventos_mariscalinos';
const pg = new EmbeddedPostgres({
  databaseDir,
  user: 'eventos_user',
  password: 'eventos_password',
  port: 5432,
  persistent: true,
  autoRehydrateSymlinks: true,
});
await pg.initialise().catch(() => {});
await pg.start();
await pg.createDatabase(targetDb).catch(() => {});

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query('SELECT 1');
console.log('PostgreSQL embebido listo en 5432, base:', targetDb);
await client.end();
console.log('Manteniendo servidor activo... Ctrl+C para detener.');
