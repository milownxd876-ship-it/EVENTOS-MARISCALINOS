/**
 * Configuración y conexión de base de datos SQLite3.
 * Utiliza el módulo oficial y nativo 'node:sqlite' (DatabaseSync) disponible en Node.js,
 * garantizando cero dependencias externas y alto rendimiento.
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolver la ruta del directorio data/ para almacenar el archivo sqlite
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dataDir = join(__dirname, '../../data');

// Asegurar que el directorio de datos exista
mkdirSync(dataDir, { recursive: true });

// Ruta del archivo de base de datos SQLite
const dbPath = process.env.SQLITE_DB_PATH || join(dataDir, 'app.sqlite');

// Instancia única compartida de la base de datos
export const db = new DatabaseSync(dbPath);

// Activar soporte estricto de integridad referencial (Claves Foráneas), modo WAL y timeout de espera
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');

export default db;
