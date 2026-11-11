import 'dotenv/config';
import { pool, checkHealth } from '../server/db.js';

try {
  const ok = await checkHealth();
  console.log(`PostgreSQL: ${ok ? 'OK (SELECT 1)' : 'SIN RESPUESTA'}`);
  const { rows } = await pool.query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN (
      'institucion_educativa','rol','usuario','categoria','evento','inscripcion','constancia','imagen_evento','notificacion','log_auditoria'
    ) ORDER BY table_name`
  );
  console.log(`Tablas del MVP encontradas: ${rows.length}/10`);
  rows.forEach((r) => console.log(` - ${r.table_name}`));
  if (rows.length < 10) console.log('Ejecuta: npm run db:migrate');
} catch (err) {
  console.error(`No se pudo conectar a PostgreSQL: ${err.message}`);
  console.error('Verifica DATABASE_URL en .env y que el servidor esté arriba.');
  process.exitCode = 1;
} finally {
  await pool.end();
}
