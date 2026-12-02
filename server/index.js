import 'dotenv/config';
import { closePool } from './db.js';
import app from './app.js';
import { inicializarBD } from './setup.js';

if (!process.env.DATABASE_URL) {
  console.error('Falta DATABASE_URL');
  process.exit(1);
}
if (!process.env.JWT_SECRET) {
  console.error('Falta JWT_SECRET');
  process.exit(1);
}

const port = Number(process.env.PORT ?? 4000);
const server = app.listen(port, () => {
  console.log(`API en http://localhost:${port}`);
});

// Corre migraciones y seed automáticamente al arrancar
inicializarBD();

process.on('SIGINT', async () => {
  server.close();
  await closePool();
  process.exit(0);
});
