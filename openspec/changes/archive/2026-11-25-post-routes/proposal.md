# Proposal

## Why

Para cumplir estrictamente con el Principio de Responsabilidad Única (SRP) y mantener una arquitectura en capas desacoplada, el sistema requiere un enrutador REST dedicado (`src/routes/postRoutes.js`). Este módulo se encarga exclusivamente de mapear los endpoints protegidos para crear publicaciones, consultar el feed social personalizado y eliminar publicaciones propias, garantizando que ninguna operación se ejecute sin un token de sesión válido (RN-02) y que las rutas se integren de forma limpia bajo el prefijo `/api/v1/posts`.

## What Changes

- Creación del archivo `src/routes/postRoutes.js` instanciando `express.Router()`.
- Importación de `authenticateToken` desde `src/middlewares/authMiddleware.js`.
- Importación de los controladores `createNewPost`, `getFeed` y `removePost` desde `src/controllers/postController.js`.
- Aplicación de seguridad global en el router mediante `router.use(authenticateToken)` para asegurar el acceso restringido (RN-02) a todas las rutas de publicaciones.
- Definición de los endpoints RESTful en formato kebab-case/plural:
  - `POST /`: Creación de una nueva publicación con nivel de privacidad (`createNewPost`). Al montarse bajo `/api/v1/posts`, expone `POST /api/v1/posts`.
  - `GET /`: Consulta del feed personalizado con filtrado de privacidad según el usuario autenticado (`getFeed`). Expone `GET /api/v1/posts`.
  - `DELETE /:id`: Eliminación de una publicación específica con verificación estricta de propiedad (`removePost`). Expone `DELETE /api/v1/posts/:id`.
- Exportación del router en formato estándar ES Modules para su integración en `app.js` (`export default router; export { router as postRoutes, router };`).
- Creación de pruebas de integración HTTP en `tests/postRoutes.test.js`.

## Capabilities

### New Capabilities
- `post-routing`: Exposición declarativa y modular de endpoints RESTful protegidos para la creación, consulta y eliminación de publicaciones en la red escolar.

### Modified Capabilities
- *(Ninguna; se integra el enrutador modular en la arquitectura `src/routes/` del sistema).*

## Impact

- **Rutas:** Nuevo archivo `src/routes/postRoutes.js`.
- **Middlewares:** Consumo de `src/middlewares/authMiddleware.js`.
- **Controladores:** Consumo de `src/controllers/postController.js`.
- **Seguridad:** Aplicación universal de la regla RN-02 sobre los recursos de publicaciones.
- **Pruebas:** Archivo `tests/postRoutes.test.js` y actualización del script `test` en `package.json`.
