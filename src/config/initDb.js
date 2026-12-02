/**
 * Script de inicialización de esquema SQL para SQLite3.
 *
 * Define y ejecuta de manera idempotente la creación de las tablas principales
 * del sistema ('users', 'posts' y 'friends') garantizando integridad referencial
 * con ON DELETE CASCADE, unicidad y restricciones CHECK de visibilidad y estado.
 */

import { pathToFileURL } from 'node:url';
import db from './database.js';

/**
 * Sentencia DDL para la tabla 'users':
 * - id: Identificador único autoincremental.
 * - full_name: Nombre completo del usuario (obligatorio).
 * - email: Correo electrónico único obligatorio (RNF-02, RN-01).
 * - password_hash: Hash de la contraseña (nunca texto plano, RNF-01).
 * - created_at: Fecha y hora de registro automática en UTC.
 */
export const CREATE_USERS_TABLE = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`;

/**
 * Sentencia DDL para la tabla 'posts':
 * - id: Identificador único de la publicación.
 * - user_id: Clave foránea referenciando a users(id) con borrado en cascada.
 * - content: Texto del estado o publicación.
 * - visibility: Nivel de privacidad con restricción CHECK ('PUBLIC', 'FRIENDS', 'PRIVATE').
 * - created_at: Marca de tiempo de la publicación.
 */
export const CREATE_POSTS_TABLE = `
  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    visibility TEXT NOT NULL DEFAULT 'PUBLIC' CHECK(visibility IN ('PUBLIC', 'FRIENDS', 'PRIVATE')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`;

/**
 * Sentencia DDL para la tabla 'friends':
 * - id: Identificador único del vínculo.
 * - user_id: Usuario que inicia o participa en la relación.
 * - friend_id: Usuario amigo/receptor de la relación.
 * - status: Estado del vínculo con CHECK ('PENDING', 'ACCEPTED').
 * - created_at: Marca de tiempo de la creación del vínculo.
 * - UNIQUE(user_id, friend_id): Previene duplicidad de relaciones directas.
 */
export const CREATE_FRIENDS_TABLE = `
  CREATE TABLE IF NOT EXISTS friends (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    friend_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACCEPTED' CHECK(status IN ('PENDING', 'ACCEPTED')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, friend_id)
  );
`;

/**
 * Inicializa el esquema de la base de datos de forma idempotente.
 *
 * @param {object} [databaseInstance=db] - Instancia de conexión SQLite3 a utilizar.
 * @returns {Promise<{ ok: boolean, tables: string[] }>}
 */
export async function initializeDatabase(databaseInstance = db) {
  try {
    // 1. Garantizar que las claves foráneas estén activas en la conexión
    databaseInstance.exec('PRAGMA foreign_keys = ON;');

    // 2. Ejecutar DDL para cada una de las tablas en orden de dependencia
    databaseInstance.exec(CREATE_USERS_TABLE);
    databaseInstance.exec(CREATE_POSTS_TABLE);
    databaseInstance.exec(CREATE_FRIENDS_TABLE);

    const tables = ['users', 'posts', 'friends'];
    console.log('✓ [SQLite3] Esquema de base de datos inicializado correctamente:');
    console.log(`  - Tablas verificadas/creadas: ${tables.join(', ')}`);
    console.log('  - Integridad referencial (FOREIGN KEYS): ACTIVADA');

    return { ok: true, tables };
  } catch (error) {
    console.error('✖ [SQLite3] Error al inicializar el esquema de base de datos:', error.message);
    throw error;
  }
}

// Ejecución autónoma cuando el script es invocado directamente desde CLI:
// Ejemplo: node src/config/initDb.js o npm run db:init
const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  initializeDatabase()
    .then(() => {
      console.log('✓ Proceso de inicialización finalizado.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('✖ Fallo en la inicialización:', err);
      process.exit(1);
    });
}
