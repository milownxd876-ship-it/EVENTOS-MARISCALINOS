import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from '../server/db.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const seedFile = join(root, 'db', 'seeds', '001_seed.sql');

if (!existsSync(seedFile)) {
  console.error(`No se encontró ${seedFile}`);
  await pool.end();
  process.exit(1);
}

const sql = readFileSync(seedFile, 'utf8');
await withTransaction(async (client) => {
  await client.query(sql);

  const { rows: ie } = await client.query(
    'SELECT id_ie FROM institucion_educativa WHERE dominio_correo = $1',
    ['mariscal.edu.pe'],
  );
  if (!ie.length) return;

  const { rows: roles } = await client.query('SELECT id_rol, nombre FROM rol');
  const rolId = Object.fromEntries(roles.map((r) => [r.nombre, r.id_rol]));

  const demo = [
    { correo: 'admin@mariscal.edu.pe', clave: 'Admin123!', nombres: 'Admin', apellidos: 'Mariscal', rol: 'administrador', grado: null },
    { correo: 'docente@mariscal.edu.pe', clave: 'Docente123!', nombres: 'Docente', apellidos: 'Mariscal', rol: 'docente', grado: null },
    { correo: 'estudiante@mariscal.edu.pe', clave: 'Estudiante123!', nombres: 'Estudiante', apellidos: 'Mariscal', rol: 'estudiante', grado: '5.° A' },
  ];

  for (const u of demo) {
    const hash = await bcrypt.hash(u.clave, 10);
    await client.query(
      `INSERT INTO usuario (id_ie, id_rol, nombres, apellidos, correo, contrasena_hash, grado_seccion)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (correo) DO NOTHING`,
      [ie[0].id_ie, rolId[u.rol], u.nombres, u.apellidos, u.correo, hash, u.grado],
    );
  }
});
console.log('Seeds cargados.');
await pool.end();
