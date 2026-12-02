# Proposal

## Why

El sistema requiere una capa de persistencia relacional local en SQLite3 para gestionar usuarios, publicaciones y relaciones de amistad. Actualmente no se dispone de un mecanismo automatizado e idempotente para inicializar el esquema de base de datos con las restricciones de integridad referencial, unicidad y reglas de negocio requeridas, lo que impide el arranque seguro y consistente de la aplicación.

## What Changes

- Creación del módulo de inicialización del esquema SQL en `src/config/initDb.js`.
- Definición e inicialización idempotente (`CREATE TABLE IF NOT EXISTS`) de las 3 tablas principales en snake_case:
  - `users`: Identificador autoincremental, nombre completo (`full_name`), correo único (`email`), contraseña hasheada (`password_hash`) y marca de tiempo (`created_at`).
  - `posts`: Identificador autoincremental, referencia foránea a usuario (`user_id` con `ON DELETE CASCADE`), contenido (`content`), visibilidad con restricción `CHECK(visibility IN ('PUBLIC', 'FRIENDS', 'PRIVATE'))` y marca de tiempo (`created_at`).
  - `friends`: Identificador autoincremental, referencias foráneas a usuarios (`user_id` y `friend_id` con `ON DELETE CASCADE`), estado con restricción `CHECK(status IN ('PENDING', 'ACCEPTED'))`, marca de tiempo (`created_at`) y restricción de unicidad compuesta `UNIQUE(user_id, friend_id)`.
- Exportación de la función `initializeDatabase()` que consume la instancia `db` de `src/config/database.js`, activa el soporte de claves foráneas (`PRAGMA foreign_keys = ON;`) y ejecuta el DDL registrando mensajes informativos en consola.
- Adición de scripts de ejecución manual en `package.json` (`npm run db:init`) y punto de enlace para invocación al arranque del servidor.

## Capabilities

### New Capabilities
- `database-schema`: Definición, configuración e inicialización idempotente del esquema de datos relacional en SQLite3 para usuarios, publicaciones y amistades con integridad referencial.

### Modified Capabilities
- *(Ninguna; se trata de una nueva capacidad base de persistencia).*

## Impact

- **Código nuevo:** Creación del archivo `src/config/initDb.js` y configuración de soporte en `src/config/database.js`.
- **Scripts:** Adición del comando `"db:init": "node src/config/initDb.js"` en `package.json`.
- **Motor de Base de Datos:** SQLite3 (requiere activación explícita de `PRAGMA foreign_keys = ON`).
- **Compatibilidad:** Totalmente idempotente; no afecta datos existentes si las tablas ya fueron creadas.
