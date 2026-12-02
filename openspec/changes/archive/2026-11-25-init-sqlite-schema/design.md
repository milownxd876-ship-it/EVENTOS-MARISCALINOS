# Design

## Context

El sistema precisa persistencia relacional local con SQLite3. La aplicación requiere definir las tablas centrales de usuario, publicaciones y red de amigos en `src/config/initDb.js`. En SQLite3, el soporte de integridad referencial (`FOREIGN KEY`) viene desactivado por defecto por compatibilidad retrospectiva, por lo que debe activarse programáticamente al establecer la conexión. Véase `proposal.md` para la justificación general y `specs/database-schema/spec.md` para los contratos funcionales.

## Goals / Non-Goals

**Goals:**
- Proporcionar un script/función exportada `initializeDatabase()` idempotente y segura para crear las tablas `users`, `posts` y `friends`.
- Habilitar explícitamente `PRAGMA foreign_keys = ON;` para que los `ON DELETE CASCADE` se ejecuten efectivamente.
- Aplicar restricciones declarativas estrictas: `UNIQUE(email)`, `UNIQUE(user_id, friend_id)` y `CHECK` en visibilidad y estado.
- Permitir ejecución autónoma desde línea de comandos (`npm run db:init`) o mediante importación programática en el arranque (`app.js`).

**Non-Goals:**
- No incluye migraciones complejas hacia adelante/atrás (tipo up/down alter table); se enfoca en el DDL base de inicialización.
- No incluye lógica de hash de contraseñas ni endpoints de API HTTP (pertenecen a capas de servicios y controladores posteriores).
- No gestiona seeding de datos iniciales en este componente (se mantiene enfocado en el esquema DDL).

## Decisions

1. **Uso de sentencias DDL unificadas con `CREATE TABLE IF NOT EXISTS`**
   - *Decisión:* Encapsular las sentencias DDL dentro de un bloque SQL ejecutado secuencialmente o mediante `db.exec()`.
   - *Alternativa descartada:* Consultar la tabla `sqlite_master` para verificar manualmente si la tabla existe antes de crearla.
   - *Razón:* `CREATE TABLE IF NOT EXISTS` es nativo, estándar y garantiza idempotencia atómica sin lógica procedural innecesaria.

2. **Habilitación de claves foráneas mediante `PRAGMA foreign_keys = ON;`**
   - *Decisión:* Ejecutar el comando pragma al inicio de la función de inicialización y antes de crear las tablas con claves foráneas.
   - *Alternativa descartada:* Confiar en que el cliente o la configuración externa del driver active las foráneas.
   - *Razón:* Garantiza que las restricciones `ON DELETE CASCADE` de `posts` y `friends` se respeten sin depender de configuración externa.

3. **Restricciones CHECK a nivel de columna/tabla**
   - *Decisión:* Validar `visibility IN ('PUBLIC', 'FRIENDS', 'PRIVATE')` y `status IN ('PENDING', 'ACCEPTED')` directamente en el motor SQL.
   - *Alternativa descartada:* Validar únicamente en la capa de aplicación (JavaScript).
   - *Razón:* La validación a nivel de base de datos ofrece defensa en profundidad contra inconsistencias por inserciones directas o errores de software.

4. **Patrón de exportación e invocación dual**
   - *Decisión:* `initDb.js` exporta `initializeDatabase()` retornando una promesa, y además detecta si es ejecutado directamente (`import.meta.url === pathToFileURL(process.argv[1]).href` o equivalente CJS) para ejecutarse de forma independiente con `node src/config/initDb.js`.
   - *Razón:* Brinda flexibilidad tanto para scripts en `package.json` (`"db:init": "node src/config/initDb.js"`) como para invocación automática al levantar el servidor.

## Risks / Trade-offs

- **[Claves foráneas inactivas en conexiones nuevas]** → Asegurar que `src/config/database.js` también ejecute `PRAGMA foreign_keys = ON;` en cada nueva conexión que instancie para la aplicación.
- **[Migraciones futuras de esquema]** → `CREATE TABLE IF NOT EXISTS` no altera tablas ya existentes si cambian columnas más adelante; en etapas posteriores se requerirá un gestor de migraciones DDL si se alteran las columnas.
- **[Concurrencia de bloqueo en SQLite3]** → La inicialización ocurre al arranque del servicio o de manera aislada vía CLI, por lo que no compite con transacciones concurrentes de usuarios.

## Migration Plan

1. Crear el conector base `src/config/database.js` si no está configurado, o conectarse a la instancia existente.
2. Implementar `src/config/initDb.js` con las sentencias DDL y la exportación de `initializeDatabase()`.
3. Registrar `"db:init": "node src/config/initDb.js"` en el `package.json`.
4. Ejecutar la verificación inicial y documentar la invocación opcional en el punto de entrada principal.
