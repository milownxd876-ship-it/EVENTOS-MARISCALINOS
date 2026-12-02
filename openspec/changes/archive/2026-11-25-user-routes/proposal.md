# Proposal

## Why

Para cumplir estrictamente con el Principio de Responsabilidad Única (SRP) y mantener una arquitectura en capas desacoplada en el backend, el sistema requiere un enrutador REST dedicado (`src/routes/userRoutes.js`). Este módulo se encarga exclusivamente de mapear los endpoints protegidos para la consulta y modificación de perfiles de usuario, búsqueda en el directorio y gestión de amistades escolares, garantizando la aplicación uniforme del middleware de autenticación (`authenticateToken`) y la prevención de colisiones en rutas dinámicas.

## What Changes

- Creación del archivo `src/routes/userRoutes.js` instanciando `express.Router()`.
- Importación de `authenticateToken` desde `src/middlewares/authMiddleware.js`.
- Importación de los métodos del controlador desde `src/controllers/userController.js`: `getMyProfile`, `updateMyProfile`, `getUserProfileById`, `searchUsers` y `connectFriend`.
- Aplicación de seguridad global en el router mediante `router.use(authenticateToken)` para asegurar el acceso restringido (RN-02) a todas las rutas.
- Configuración de endpoints REST siguiendo el orden crítico de resolución (estáticas antes de parametrizadas):
  - `GET /me`: Obtención del perfil propio completo del usuario autenticado (`getMyProfile`).
  - `PUT /me` y `PATCH /me`: Actualización del perfil propio (`updateMyProfile`).
  - `GET /search`: Búsqueda de usuarios registrados mediante parámetro de consulta `?q=` (`searchUsers`).
  - `GET /:id`: Consulta del perfil público sanitizado de otro usuario (`getUserProfileById`).
  - `POST /:id/friends` (y `POST /friends/:id`): Registro de vínculo de amistad (`connectFriend`).
- Exportación del router en formato estándar ES Modules para su integración en `app.js` bajo el prefijo `/api/v1/users`.
- Creación de pruebas automatizadas en `tests/userRoutes.test.js` verificando el montaje del router, la protección por token, el orden de despacho de rutas y la respuesta ante métodos no autorizados.

## Capabilities

### New Capabilities
- `user-routing`: Exposición declarativa y ordenada de endpoints RESTful protegidos para la gestión de usuarios, perfiles, búsquedas y relaciones sociales en la plataforma.

### Modified Capabilities
- *(Ninguna; se integra el enrutador modular en la arquitectura de `src/routes/`).*

## Impact

- **Rutas:** Nuevo archivo `src/routes/userRoutes.js`.
- **Middlewares:** Consumo de `src/middlewares/authMiddleware.js`.
- **Controladores:** Consumo de `src/controllers/userController.js`.
- **Seguridad:** Cumplimiento de regla RN-02 (acceso restringido mediante token JWT) para todos los endpoints de usuarios.
- **Pruebas:** Archivo de prueba de integración `tests/userRoutes.test.js` y actualización del script `test` en `package.json`.
