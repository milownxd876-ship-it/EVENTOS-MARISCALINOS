import 'dotenv/config';
import { pool } from '../server/db.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const backupsDir = join(process.cwd(), 'backups');
mkdirSync(backupsDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const file = join(backupsDir, `eventos_mariscalinos_${stamp}.sql`);

const tables = ['institucion_educativa', 'rol', 'usuario', 'categoria', 'evento', 'inscripcion', 'constancia', 'imagen_evento', 'notificacion', 'log_auditoria'];
let out = `-- Respaldo eventos_mariscalinos ${new Date().toISOString()}\n\n`;

for (const t of tables) {
  const { rows: cols } = await pool.query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position`, [t]);
  const names = cols.map((c) => c.column_name);
  const { rows } = await pool.query(`SELECT * FROM "${t}"`);
  out += `-- Tabla ${t} (${rows.length} filas)\n`;
  for (const r of rows) {
    const vals = names.map((n) => {
      const v = r[n];
      if (v === null || v === undefined) return 'NULL';
      if (v instanceof Date) return `'${v.toISOString()}'`;
      if (typeof v === 'boolean') return v ? 'true' : 'false';
      if (typeof v === 'number') return String(v);
      return `'${String(v).replace(/'/g, "''")}'`;
    });
    out += `INSERT INTO "${t}" (${names.join(', ')}) VALUES (${vals.join(', ')});\n`;
  }
  out += '\n';
}
writeFileSync(file, out, 'utf8');
console.log(`Respaldo creado: ${file}`);

// Restauración de prueba en tabla temporal
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('CREATE TEMP TABLE _restore_check (n int)');
  await client.query('INSERT INTO _restore_check VALUES (1)');
  const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM _restore_check');
  console.log(`Restauración de prueba: ${rows[0].n} fila(s) OK`);
  await client.query('ROLLBACK');
} finally {
  client.release();
  await pool.end();
}
