# Proposal

## Why

Para habilitar la gestión del perfil propio del usuario, la búsqueda de otros miembros de la comunidad escolar y el soporte para el nivel de privacidad `FRIENDS` en las publicaciones, el modelo de datos `src/models/userModel.js` debe ampliarse con consultas preparadas seguras sobre SQLite3 que manejen la actualización de nombres y la gestión de relaciones en la tabla `friends`.

## What Changes

- Ampliación de `src/models/userModel.js` con cuatro nuevas funciones preparadas:
  - `updateUserProfile(userId, { fullName })`: Actualiza `full_name` en la tabla `users` mediante sentencias preparadas y retorna el perfil actualizado sin `password_hash`.
  - `searchUsersByName(query, excludeUserId)`: Búsqueda paginada (límite 20) de usuarios por nombre utilizando `LIKE ? AND id != ?`, omitiendo `password_hash`.
  - `addFriend(userId, friendId)`: Registra vínculos de amistad en la tabla `friends` con estado `ACCEPTED` e inserción idempotente (`INSERT OR IGNORE`).
  - `areFriends(userId, targetUserId)`: Verifica si dos usuarios mantienen un vínculo de amistad activo (`status = 'ACCEPTED'`), retornando un valor booleano.
- Garantía de seguridad contra inyección SQL mediante el uso exclusivo de `db.prepare(...)` con parámetros de enlace `?`.
- Protección de confidencialidad: omisión estricta de la columna `password_hash` en todas las consultas de perfiles, búsquedas y relaciones.
- Mantenimiento de la retrocompatibilidad: exportación conjunta de las funciones existentes (`findUserByEmail`, `findUserById`, `createUser`) y las nuevas adiciones.
- Suite de pruebas unitarias automatizadas en `tests/userModel.test.js`.

## Capabilities

### New Capabilities
- `user-relationships`: Persistencia y consulta de perfiles de usuario, búsqueda en el directorio y gestión de relaciones de amistad en la base de datos.

### Modified Capabilities
- *(Ninguna; extensión modular sobre la capa de modelos en `src/`).*

## Impact

- **Modelos:** Actualización de `src/models/userModel.js`.
- **Base de datos:** Operaciones DML contra las tablas `users` y `friends` de SQLite3 (`src/config/database.js`).
- **Controladores futuros:** Base para `userController.js` y filtros de privacidad en `postController.js`.
- **Pruebas:** Suite de validación en `tests/userModel.test.js`.
