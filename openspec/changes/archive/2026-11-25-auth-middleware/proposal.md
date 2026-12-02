# Proposal

## Why

Para proteger las rutas privadas del sistema y asegurar el cumplimiento estricto de la regla de acceso restringido (RN-02), la API requiere un middleware de autenticación (`src/middlewares/authMiddleware.js`). Este componente intercepta las solicitudes protegidas, valida el token JWT proporcionado en el encabezado HTTP, verifica que el usuario permanezca activo en la base de datos e inyecta la identidad del solicitante en `req.user` para su consumo en los controladores posteriores.

## What Changes

- Creación del archivo `src/middlewares/authMiddleware.js` con el middleware `authenticateToken` envuelto en `asyncHandler`.
- Validación sintáctica de la cabecera `Authorization`: comprobación de existencia y del esquema estándar `Bearer <token>`. Lanzamiento inmediato de `AppError(401)` si falta o el formato es incorrecto.
- Verificación criptográfica del token mediante `verifyToken(token)` (`src/utils/token.js`), asegurando firma válida y vigencia temporal.
- Verificación de existencia del usuario en la base de datos mediante `findUserById(decoded.userId)` (`src/models/userModel.js`), invalidando sesiones de usuarios eliminados con `AppError(401)`.
- Inyección de contexto seguro en el objeto de la petición (`req.user = { id, email, fullName }`) y delegación con `next()`.
- Exportación estándar bajo ES Modules (`export { authenticateToken }`).
- Creación de suite de pruebas unitarias y de integración en `tests/authMiddleware.test.js`.

## Capabilities

### New Capabilities
- `access-control`: Control de acceso y autorización mediante validación de cabeceras Bearer JWT y contextualización de la sesión del usuario.

### Modified Capabilities
- *(Ninguna; nueva capacidad de middleware de seguridad transversal).*

## Impact

- **Middlewares:** Nuevo archivo `src/middlewares/authMiddleware.js`.
- **Dependencias internas:** Consumo de `src/utils/token.js`, `src/models/userModel.js`, `src/utils/AppError.js` y `src/utils/asyncHandler.js`.
- **Controladores futuros:** Disponibilidad de `req.user.id`, `req.user.email` y `req.user.fullName` en rutas protegidas.
- **Pruebas:** Archivo `tests/authMiddleware.test.js`.
