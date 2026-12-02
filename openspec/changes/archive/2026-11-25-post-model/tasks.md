# Tasks

## 1. Implementación del Modelo de Publicaciones (src/models/postModel.js)

- [x] 1.1 Implementar en `src/models/postModel.js` la función `createPost({ userId, content, visibility })` utilizando sentencias preparadas de SQLite3 (`db.prepare(?)`), validando visibilidad (`PUBLIC`, `FRIENDS`, `PRIVATE`) y retornando el registro insertado junto con `author_name` (`users.full_name`).
- [x] 1.2 Implementar en `src/models/postModel.js` la función `getVisiblePostsForUser(requesterUserId)` con la consulta SQL estructurada que aplica el filtro de los 3 niveles de privacidad (`PUBLIC`, propio y `FRIENDS` con subconsulta en la tabla `friends`), ordenado cronológicamente de forma descendente (`ORDER BY posts.created_at DESC`).
- [x] 1.3 Implementar en `src/models/postModel.js` las funciones `findPostById(postId)` y `deletePostById(postId)` con sentencias preparadas, exportando todas las funciones del modelo de forma nombrada y por defecto.

## 2. Pruebas Automatizadas y Verificación de Integración

- [x] 2.1 Crear la suite de pruebas unitarias en `tests/postModel.test.js` con `node:test` y `node:assert`, validando la creación de publicaciones, la recuperación de `author_name`, la verificación del filtro de visibilidad ante usuarios propietarios, amigos y ajenos, y la eliminación de registros.
- [x] 2.2 Actualizar el script `test` en `package.json` para incluir `tests/postModel.test.js` y ejecutar `npm test` verificando que el 100% de la suite de pruebas pase satisfactoriamente.
