/**
 * setup.js — corre migraciones y seed al arrancar el servidor si las tablas no existen.
 * Solo se ejecuta una vez: si las tablas ya existen, no hace nada.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool, withTransaction } from './db.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const migrationsDir = join(root, 'db', 'migrations');

async function tablaExiste(client, nombre) {
  const { rows } = await client.query(
    `SELECT 1 FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name = $1`,
    [nombre],
  );
  return rows.length > 0;
}

async function correrMigraciones() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    varchar(50) PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  if (!existsSync(migrationsDir)) return;

  const archivos = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.up.sql'))
    .sort();

  for (const archivo of archivos) {
    const version = archivo.replace('.up.sql', '');
    const { rows } = await pool.query(
      'SELECT 1 FROM schema_migrations WHERE version = $1',
      [version],
    );
    if (rows.length) {
      console.log(`[setup] skip migración ${version} (ya aplicada)`);
      continue;
    }
    const sql = readFileSync(join(migrationsDir, archivo), 'utf8');
    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
    });
    console.log(`[setup] migración aplicada: ${version}`);
  }
}

async function correrSeed(client) {
  const DOMINIO = 'mariscal.edu.pe';

  // Institución
  await client.query(
    `INSERT INTO institucion_educativa (nombre, dominio_correo, direccion)
     VALUES ('Colegio Mariscal Cáceres', $1, 'Colegio Mariscal Cáceres')
     ON CONFLICT (dominio_correo) DO NOTHING`,
    [DOMINIO],
  );

  // Roles
  for (const [nombre, desc] of [
    ['estudiante', 'Estudiante del colegio'],
    ['docente', 'Docente autorizado'],
    ['administrador', 'Administrador del sistema'],
  ]) {
    await client.query(
      `INSERT INTO rol (nombre, descripcion) VALUES ($1, $2) ON CONFLICT (nombre) DO NOTHING`,
      [nombre, desc],
    );
  }

  // Categorías
  for (const [nombre, desc] of [
    ['Cultura', 'Eventos culturales'],
    ['Deporte', 'Eventos deportivos'],
    ['Arte', 'Eventos de arte'],
    ['Ciencia', 'Eventos de ciencia'],
    ['Académico', 'Eventos académicos'],
  ]) {
    await client.query(
      `INSERT INTO categoria (nombre, descripcion) VALUES ($1, $2) ON CONFLICT (nombre) DO NOTHING`,
      [nombre, desc],
    );
  }

  // Cuentas demo
  const { rows: ie } = await client.query(
    'SELECT id_ie FROM institucion_educativa WHERE dominio_correo = $1',
    [DOMINIO],
  );
  if (!ie.length) return;

  const { rows: roles } = await client.query('SELECT id_rol, nombre FROM rol');
  const rolId = Object.fromEntries(roles.map((r) => [r.nombre, r.id_rol]));

  const cuentas = [
    { correo: 'admin@mariscal.edu.pe',      clave: 'Admin123!',      nombres: 'Admin',      apellidos: 'Mariscal', rol: 'administrador', grado: null },
    { correo: 'docente@mariscal.edu.pe',    clave: 'Docente123!',    nombres: 'Docente',    apellidos: 'Mariscal', rol: 'docente',       grado: null },
    { correo: 'estudiante@mariscal.edu.pe', clave: 'Estudiante123!', nombres: 'Estudiante', apellidos: 'Mariscal', rol: 'estudiante',    grado: '5.° A' },
  ];

  for (const u of cuentas) {
    const hash = await bcrypt.hash(u.clave, 10);
    await client.query(
      `INSERT INTO usuario
         (id_ie, id_rol, nombres, apellidos, correo, contrasena_hash, grado_seccion, acepta_privacidad)
       VALUES ($1, $2, $3, $4, $5, $6, $7, true)
       ON CONFLICT (correo) DO NOTHING`,
      [ie[0].id_ie, rolId[u.rol], u.nombres, u.apellidos, u.correo, hash, u.grado],
    );
    console.log(`[setup] cuenta demo lista: ${u.correo}`);
  }
}

export async function inicializarBD() {
  try {
    console.log('[setup] Verificando base de datos…');

    await correrMigraciones();

    // Solo corre el seed si la tabla usuario está vacía
    const client = await pool.connect();
    try {
      const existe = await tablaExiste(client, 'usuario');
      if (!existe) {
        console.log('[setup] Tabla usuario no encontrada, saltando seed.');
        return;
      }
      const { rows } = await client.query('SELECT COUNT(*) AS total FROM usuario');
      if (Number(rows[0].total) > 0) {
        console.log('[setup] Base de datos ya tiene usuarios, seed omitido.');
        return;
      }
      await withTransaction(correrSeed);
      console.log('[setup] Seed completado.');
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('[setup] Error al inicializar la base de datos:', err.message);
  }
}
