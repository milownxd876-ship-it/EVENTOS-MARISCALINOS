# Proposal

## Why

Para cumplir con el Principio de Responsabilidad Única (SRP) y salvaguardar la integridad y privacidad de las publicaciones escolares, el sistema requiere un controlador desacoplado (`src/controllers/postController.js`). Este módulo gestiona las peticiones HTTP para crear publicaciones (RF-03), consultar el feed personalizado filtrado por visibilidad (RF-04) y eliminar contenido bajo estricto control de propiedad (RN-03), asegurando respuestas homogéneas bajo el estándar JSON de la API.

## What Changes

- Creación del archivo `src/controllers/postController.js` con las funciones asíncronas envueltas en `asyncHandler`:
  - `createNewPost`: Valida que `content` sea una cadena no vacía (1 a 1000 caracteres) y que `visibility` pertenezca a `['PUBLIC', 'FRIENDS', 'PRIVATE']` (asignando `'PUBLIC'` por defecto). Persiste la publicación mediante `createPost` con `req.user.id` y responde con código HTTP 201 Created.
  - `getFeed`: Obtiene el feed personalizado del usuario autenticado (`req.user.id`) invocando `getVisiblePostsForUser` y responde con código HTTP 200 OK devolviendo `{ posts: [...] }`.
  - `removePost`: Valida el identificador numérico de la publicación (`req.params.id`), comprueba su existencia con `findPostById` (404 Not Found si no existe) y aplica la regla de propiedad de modificación (RN-03): si `post.user_id !== req.user.id`, deniega el acceso con código HTTP 403 Forbidden. Si es el propietario, elimina el registro mediante `deletePostById` y responde con código HTTP 200 OK.
- Integración con el modelo de datos `src/models/postModel.js` (`createPost`, `getVisiblePostsForUser`, `findPostById`, `deletePostById`).
- Integración con las utilidades `src/utils/AppError.js`, `src/utils/response.js` y `src/utils/asyncHandler.js`.
- Creación de la suite de pruebas unitarias y de integración en `tests/postController.test.js`.

## Capabilities

### New Capabilities
- `posts-feed`: Controladores HTTP para la gestión de publicaciones, obtención de feed según niveles de visibilidad social y eliminación restringida por propiedad.

### Modified Capabilities
- *(Ninguna; se establece el controlador en la arquitectura `src/controllers/` del sistema).*

## Impact

- **Controladores:** Nuevo archivo `src/controllers/postController.js`.
- **Modelos:** Consumo directo de `src/models/postModel.js`.
- **Seguridad:** Cumplimiento de regla de negocio RN-03 (prohibición de eliminar publicaciones ajenas, 403 Forbidden) y validación de entrada (400 Bad Request).
- **Pruebas:** Archivo `tests/postController.test.js` y actualización del script `test` en `package.json`.
