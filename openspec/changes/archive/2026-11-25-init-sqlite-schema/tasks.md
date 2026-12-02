# Tasks

## 1. Configuración de Base de Datos y Conexión

- [x] 1.1 Crear la estructura de directorios `src/config/` y verificar o configurar la instancia de base de datos en `src/config/database.js` con soporte para SQLite3 y activación de `PRAGMA foreign_keys = ON;`.
- [x] 1.2 Agregar el comando de inicialización `"db:init": "node src/config/initDb.js"` en la sección `scripts` de `package.json` y verificar que se ejecute sin errores de sintaxis.

## 2. Implementación del Script de Inicialización de Esquema SQL

- [x] 2.1 Definir en `src/config/initDb.js` la sentencia DDL idempotente para la tabla `users` (con `id INTEGER PRIMARY KEY AUTOINCREMENT`, `full_name TEXT NOT NULL`, `email TEXT NOT NULL UNIQUE`, `password_hash TEXT NOT NULL` y `created_at DATETIME DEFAULT CURRENT_TIMESTAMP`) y verificar su correcta sintaxis SQL.
- [x] 2.2 Definir en `src/config/initDb.js` la sentencia DDL idempotente para la tabla `posts` (con `user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`, `content TEXT NOT NULL`, `visibility TEXT NOT NULL DEFAULT 'PUBLIC' CHECK(visibility IN ('PUBLIC', 'FRIENDS', 'PRIVATE'))` y `created_at DATETIME DEFAULT CURRENT_TIMESTAMP`) y verificar su correcta sintaxis SQL.
- [x] 2.3 Definir en `src/config/initDb.js` la sentencia DDL idempotente para la tabla `friends` (con `user_id` y `friend_id` referenciando a `users(id) ON DELETE CASCADE`, `status TEXT NOT NULL DEFAULT 'ACCEPTED' CHECK(status IN ('PENDING', 'ACCEPTED'))`, `created_at DATETIME DEFAULT CURRENT_TIMESTAMP` y `UNIQUE(user_id, friend_id)`) y verificar su correcta sintaxis SQL.
- [x] 2.4 Implementar y exportar la función `initializeDatabase()` en `src/config/initDb.js` que active `PRAGMA foreign_keys = ON;`, ejecute las sentencias DDL sobre la instancia `db` y reporte en consola la inicialización exitosa de las tablas.
- [x] 2.5 Configurar el bloque de arranque directo en `src/config/initDb.js` para permitir la ejecución autónoma desde CLI (`node src/config/initDb.js`) documentando su invocación al arrancar el servidor principal (`app.js`).

## 3. Verificación de Restricciones e Idempotencia

- [x] 3.1 Ejecutar `node src/config/initDb.js` (o `npm run db:init`) y comprobar en SQLite3 que las tablas `users`, `posts` y `friends` existen en el catálogo `sqlite_master`.
- [x] 3.2 Reejecutar el script de inicialización de forma consecutiva y comprobar que finaliza con éxito sin generar excepciones por tablas existentes (idempotencia).
- [x] 3.3 Verificar mediante pruebas de inserción que se rechacen correos duplicados en `users`, pares duplicados en `friends`, valores no permitidos en `visibility`/`status`, y que la eliminación de un usuario borre en cascada sus posts y relaciones.
