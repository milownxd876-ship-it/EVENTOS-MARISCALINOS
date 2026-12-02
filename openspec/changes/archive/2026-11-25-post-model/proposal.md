# Proposal

## Why

Para cumplir con el Principio de Responsabilidad Única (SRP) y salvaguardar la privacidad en la red social escolar, el sistema requiere un modelo de persistencia dedicado (`src/models/postModel.js`) sobre SQLite3. Este modelo centraliza las operaciones de creación, consulta individual, eliminación y obtención del feed de publicaciones aplicando directamente en la consulta SQL el filtrado estricto por niveles de visibilidad (`PUBLIC`, `FRIENDS`, `PRIVATE`), garantizando protección total contra Inyección SQL mediante sentencias preparadas.

## What Changes

- Creación del archivo `src/models/postModel.js` utilizando la instancia `db` de SQLite3 (`src/config/database.js`).
- Implementación de las siguientes funciones con sentencias preparadas y enlace estricto de parámetros `?`:
  - `createPost({ userId, content, visibility })`: Inserta una nueva publicación en `posts` y retorna el registro creado junto con `author_name` (`users.full_name`).
  - `getVisiblePostsForUser(requesterUserId)` (RF-04): Obtiene el feed de publicaciones ordenado cronológicamente (`ORDER BY created_at DESC`), uniendo datos con `users` y filtrando mediante la cláusula WHERE los tres niveles de privacidad:
    1. `PUBLIC`: Visible para cualquier usuario del sistema.
    2. Propio (`posts.user_id = ?`): Todas las publicaciones creadas por el usuario solicitante (incluyendo sus `PRIVATE`).
    3. `FRIENDS`: Publicaciones visibles únicamente si el autor está vinculado con el solicitante con estado `ACCEPTED` en la tabla `friends`.
  - `findPostById(postId)`: Consulta un registro específico por `id` para verificación de existencia y control de propiedad (RN-03).
  - `deletePostById(postId)`: Elimina una publicación por `id` mediante sentencias preparadas y retorna un booleano indicando si la operación afectó registros (`changes > 0`).
- Validación de entradas y prevención de inyecciones SQL mediante `db.prepare(...)`.
- Creación de suite de pruebas unitarias en `tests/postModel.test.js`.

## Capabilities

### New Capabilities
- `posts-management`: Persistencia, consulta con filtrado de privacidad en base de datos y ciclo de vida de publicaciones en la comunidad escolar.

### Modified Capabilities
- *(Ninguna; se establece el modelo de datos para publicaciones en `src/models/`).*

## Impact

- **Modelos:** Nuevo módulo `src/models/postModel.js`.
- **Base de datos:** Operaciones contra las tablas `posts`, `users` y `friends` en SQLite3.
- **Seguridad:** Control estricto de visibilidad a nivel de motor relacional y prevención absoluta de SQL Injection.
- **Pruebas:** Archivo `tests/postModel.test.js` y actualización del script `test` en `package.json`.
