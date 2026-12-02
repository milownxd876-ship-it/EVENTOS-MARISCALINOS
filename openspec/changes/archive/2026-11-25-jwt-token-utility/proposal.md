# Proposal

## Why

El sistema requiere gestionar sesiones de usuario autenticadas de forma segura y sin estado (stateless) mediante JSON Web Tokens (JWT). Es necesario un módulo utilitario centralizado que estandarice la generación de tokens tras el inicio de sesión y la verificación rigurosa de su firma y vigencia en peticiones protegidas, traduciendo de manera uniforme los errores de expiración y firma no válida a respuestas HTTP 401 (Unauthorized) mediante la clase de error de la aplicación.

## What Changes

- Creación del módulo utilitario `src/utils/token.js` con las funciones `generateToken(payload)` y `verifyToken(token)`.
- Configuración de variables de entorno para JWT: `JWT_SECRET` (con validación crítica ante su ausencia) y `TOKEN_EXPIRATION` (con soporte para `process.env.JWT_EXPIRES_IN || '24h'`).
- Definición de la clase de error `AppError` en `src/utils/AppError.js` (o módulo de errores) con soporte para mensaje descriptivo y `statusCode` (401 en fallos de autenticación).
- Implementación de `generateToken(payload)` exigiendo la presencia mínima de identificador (`id` o `userId`) y correo electrónico (`email`).
- Implementación de `verifyToken(token)` dentro de un bloque `try...catch`, devolviendo el payload decodificado si es válido, y lanzando instancias de `AppError` con código HTTP 401 ante `TokenExpiredError` o `JsonWebTokenError`.
- Exportación estándar bajo ES Modules (`export { generateToken, verifyToken }`).
- Creación de suite de pruebas unitarias automatizadas (`tests/token.test.js`) cubriendo emisión, decodificación, expiración y rechazo de firmas corruptas.

## Capabilities

### New Capabilities
- `jwt-auth`: Generación, firma criptográfica y verificación estricta de tokens JWT para el mantenimiento de sesiones autenticadas y propagación del contexto de usuario.

### Modified Capabilities
- *(Ninguna; nueva capacidad utilitaria transversal para autenticación).*

## Impact

- **Código:** Nuevos archivos `src/utils/token.js` y `src/utils/AppError.js`.
- **Dependencias:** `jsonwebtoken` y `dotenv` (ya disponibles en el stack del proyecto).
- **Seguridad:** Protección contra tokens manipulados, expirados o generados sin clave secreta.
- **Middleware:** Base para la futura integración de `authMiddleware.js` que consumirá el `id`/`userId` del solicitante.
