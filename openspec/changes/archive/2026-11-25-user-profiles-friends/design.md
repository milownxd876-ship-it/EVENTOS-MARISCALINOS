# Design

## Context

El sistema almacena usuarios y relaciones de amistad en una base de datos local SQLite3 (`src/config/database.js`), gestionada por el esquema definido en `src/config/initDb.js` con las tablas `users` y `friends`. El archivo `src/models/userModel.js` actualmente encapsula la creación y búsqueda básica de usuarios para el flujo de autenticación. Este diseño define la extensión de dicho modelo para soportar la actualización de perfiles de usuario, búsqueda en el directorio y registro de vínculos de amistad necesarios para resolver reglas de privacidad `FRIENDS`. Véase `proposal.md` para la motivación y `specs/user-relationships/spec.md` para los requerimientos funcionales.

## Goals / Non-Goals

**Goals:**
- Incorporar en `src/models/userModel.js` las funciones `updateUserProfile`, `searchUsersByName`, `addFriend` y `areFriends`.
- Utilizar exclusivamente sentencias preparadas de SQLite (`db.prepare(...)`) con parámetros de enlace posicionales (`?`) para neutralizar cualquier riesgo de inyección SQL.
- Proteger la confidencialidad de las credenciales omitiendo la columna `password_hash` en todas las proyecciones de perfiles y resultados de búsqueda.
- Proveer operaciones idempotentes de inserción en la tabla `friends` (`INSERT OR IGNORE`).
- Mantener la firma asíncrona compatible con `async/await` y exportar la totalidad de las funciones del modelo.

**Non-Goals:**
- Implementación de flujos de aprobación o rechazo de solicitudes de amistad (`status = 'PENDING'`), asociándose directamente como `'ACCEPTED'`.
- Creación de rutas HTTP o controladores (se abordarán en `userController.js`).
- Modificaciones en la estructura DDL de las tablas `users` o `friends`.

## Decisions

### 1. Actualización Atómica y Retorno Limpio de Perfil
- **Decisión:** En `updateUserProfile(userId, { fullName })`, ejecutar `UPDATE users SET full_name = ? WHERE id = ?`. Si `result.changes > 0`, retornar el resultado de `findUserById(userId)`. Si `changes === 0`, retornar `null` o lanzar `AppError(404)`.
- **Razón:** Reutiliza la proyección segura de `findUserById`, garantizando que `password_hash` nunca sea devuelto y asegurando la coherencia de datos.

### 2. Búsqueda Segura con Parámetros Enlazados
- **Decisión:** En `searchUsersByName(query, excludeUserId)`, preparar la consulta:
  `SELECT id, full_name, email, created_at FROM users WHERE full_name LIKE ? AND id != ? LIMIT 20`
  y ejecutar con `stmt.all(`%${query}%`, excludeUserId)`.
- **Razón:** El uso de parámetros enlazados en lugar de interpolación de cadenas previene ataques de inyección SQL, asegurando a la vez que el usuario que realiza la búsqueda no se incluya a sí mismo en los resultados.

### 3. Vínculos de Amistad Bidireccionales e Idempotentes
- **Decisión:** En `addFriend(userId, friendId)`, ejecutar la inserción con `INSERT OR IGNORE INTO friends (user_id, friend_id, status) VALUES (?, ?, 'ACCEPTED')`. Para garantizar que la amistad sea simétrica (mutua), insertar ambos sentidos `(userId, friendId)` y `(friendId, userId)`.
- **Razón:** Permite que `areFriends(userId, targetUserId)` verifique la relación de manera directa con `SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ? AND status = 'ACCEPTED'`. Si el vínculo ya existía, `INSERT OR IGNORE` evita errores de restricción `UNIQUE`.

### 4. Retorno Booleano en `areFriends`
- **Decisión:** Evaluar el resultado con `Boolean(stmt.get(userId, targetUserId))`.
- **Razón:** Retorna un tipo de dato primitivo `true` o `false` inequívoco, listo para ser evaluado en condicionales de visibilidad de publicaciones.

## Risks / Trade-offs

- **[Riesgo: Intento de agregar como amigo a uno mismo]** → **Mitigación:** Validar `userId !== friendId` al inicio de `addFriend`, retornando `false` o lanzando `AppError(400)`.
- **[Riesgo: Búsqueda con cadenas vacías]** → **Mitigación:** Si `query` está vacía o no es un string válido, retornar un arreglo vacío `[]` inmediatamente sin consultar la base de datos.

## Migration Plan

1. Actualizar `src/models/userModel.js` añadiendo los 4 métodos y actualizando los `export`.
2. Crear la suite de pruebas unitarias `tests/userModel.test.js`.
3. Integrar en `package.json` y verificar con `npm test`.
