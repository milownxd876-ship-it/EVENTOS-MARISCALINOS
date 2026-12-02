# Tasks

## 1. Implementación del Controlador de Publicaciones (src/controllers/postController.js)

- [x] 1.1 Implementar en `src/controllers/postController.js` la constante global `ALLOWED_VISIBILITIES` y la función `createNewPost` envuelta en `asyncHandler`, validando longitud de `content` (1 a 1000 caracteres) y nivel de visibilidad (`PUBLIC` por defecto), persistiendo con `createPost` y respondiendo con código HTTP 201 Created mediante `sendSuccess`.
- [x] 1.2 Implementar en `src/controllers/postController.js` la función `getFeed` envuelta en `asyncHandler`, obteniendo las publicaciones personalizadas del usuario autenticado mediante `getVisiblePostsForUser(req.user.id)` y respondiendo con código HTTP 200 OK bajo el formato `{ status: "success", data: { posts } }`.
- [x] 1.3 Implementar en `src/controllers/postController.js` la función `removePost` envuelta en `asyncHandler`, validando el parámetro `id`, comprobando existencia con `findPostById` (404 si no existe), aplicando control estricto de propiedad RN-03 (403 Forbidden si `post.user_id !== req.user.id`), eliminando mediante `deletePostById` y respondiendo con código HTTP 200 OK.

## 2. Pruebas Automatizadas y Verificación de Integración

- [x] 2.1 Crear la suite de pruebas en `tests/postController.test.js` con `node:test` y `node:assert`, validando creación exitosa (201), visibilidad por defecto, rechazos 400 por contenido o visibilidad inválida, consulta de feed (200), y eliminación controlada (200 para el autor, 403 para usuario ajeno y 404 para identificador inexistente).
- [x] 2.2 Actualizar el script `test` en `package.json` para incluir `tests/postController.test.js` y ejecutar `npm test` verificando que el 100% de la suite de pruebas pase satisfactoriamente.
