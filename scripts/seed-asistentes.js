/**
 * scripts/seed-asistentes.js
 * Siembra usuarios de prueba con datos reales del Colegio Mariscal Cáceres.
 * Idempotente: usa ON CONFLICT DO NOTHING para no duplicar registros.
 * Uso: node scripts/seed-asistentes.js
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool, withTransaction } from '../server/db.js';

const ASISTENTES = [
  // Administradores
  {
    nombres: 'Director',
    apellidos: 'Mariscal',
    correo: 'director@mariscal.edu.pe',
    clave: 'Director123!',
    rol: 'administrador',
    grado: null,
    institucion: 'mariscal.edu.pe',
  },
  // Docentes
  {
    nombres: 'García',
    apellidos: 'Rodríguez',
    correo: 'prof.garcia@mariscal.edu.pe',
    clave: 'Docente123!',
    rol: 'docente',
    grado: null,
    institucion: 'mariscal.edu.pe',
  },
  {
    nombres: 'Muñoz',
    apellidos: 'Quispe',
    correo: 'prof.munoz@mariscal.edu.pe',
    clave: 'Docente123!',
    rol: 'docente',
    grado: null,
    institucion: 'mariscal.edu.pe',
  },
  // Estudiantes institucionales (con tildes y eñes)
  {
    nombres: 'Lucía',
    apellidos: 'Quispe',
    correo: 'lucia.quispe@mariscal.edu.pe',
    clave: 'Lucia123!',
    rol: 'estudiante',
    grado: '4.° A',
    institucion: 'mariscal.edu.pe',
  },
  {
    nombres: 'José',
    apellidos: 'Mamani',
    correo: 'jose.mamani@mariscal.edu.pe',
    clave: 'Jose123!',
    rol: 'estudiante',
    grado: '5.° B',
    institucion: 'mariscal.edu.pe',
  },
  {
    nombres: 'Ana',
    apellidos: 'Flores',
    correo: 'ana.flores@mariscal.edu.pe',
    clave: 'Ana123!',
    rol: 'estudiante',
    grado: '3.° C',
    institucion: 'mariscal.edu.pe',
  },
  {
    nombres: 'Carlos',
    apellidos: 'Ñaupas',
    correo: 'carlos.naupas@mariscal.edu.pe',
    clave: 'Carlos123!',
    rol: 'estudiante',
    grado: '4.° B',
    institucion: 'mariscal.edu.pe',
  },
  // Estudiante externo
  {
    nombres: 'Sofía',
    apellidos: 'Vargas',
    correo: 'sofia.vargas@colegio-san-carlos.edu.pe',
    clave: 'Sofia123!',
    rol: 'estudiante',
    grado: null,
    institucion: null, // externo — se asigna IE genérica
  },
];

await withTransaction(async (client) => {
  // Obtener IDs de roles
  const { rows: roles } = await client.query('SELECT id_rol, nombre FROM rol');
  const rolId = Object.fromEntries(roles.map((r) => [r.nombre, r.id_rol]));

  // Obtener IE Mariscal Cáceres
  const { rows: ieMariscal } = await client.query(
    "SELECT id_ie FROM institucion_educativa WHERE dominio_correo = 'mariscal.edu.pe'",
  );
  const idIeMariscal = ieMariscal[0]?.id_ie;
  if (!idIeMariscal) throw new Error('No se encontró la IE mariscal.edu.pe. Ejecuta db:seed primero.');

  // Obtener o crear IE genérica para externos
  let { rows: ieExt } = await client.query(
    "SELECT id_ie FROM institucion_educativa WHERE nombre = 'Colegio San Carlos'",
  );
  if (!ieExt.length) {
    const { rows: nuevo } = await client.query(
      `INSERT INTO institucion_educativa (nombre, dominio_correo)
       VALUES ('Colegio San Carlos', 'colegio-san-carlos.edu.pe')
       ON CONFLICT DO NOTHING RETURNING id_ie`,
    );
    if (nuevo.length) {
      ieExt = nuevo;
    } else {
      const { rows: existe } = await client.query(
        "SELECT id_ie FROM institucion_educativa WHERE nombre = 'Colegio San Carlos'",
      );
      ieExt = existe;
    }
  }
  const idIeExt = ieExt[0]?.id_ie ?? idIeMariscal;

  let creados = 0;
  let existentes = 0;

  for (const u of ASISTENTES) {
    const hash = await bcrypt.hash(u.clave, 10);
    const idIe = u.institucion === 'mariscal.edu.pe' ? idIeMariscal : idIeExt;
    const { rowCount } = await client.query(
      `INSERT INTO usuario (id_ie, id_rol, nombres, apellidos, correo, contrasena_hash, grado_seccion)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (correo) DO NOTHING`,
      [idIe, rolId[u.rol], u.nombres, u.apellidos, u.correo, hash, u.grado],
    );
    if (rowCount > 0) {
      console.log(`  ✓ Creado: ${u.correo} (${u.rol})`);
      creados++;
    } else {
      console.log(`  ~ Ya existe: ${u.correo}`);
      existentes++;
    }
  }

  console.log(`\nResumen: ${creados} creados, ${existentes} ya existían.`);
});

console.log('\n✓ Seed de asistentes completado.');
await pool.end();
