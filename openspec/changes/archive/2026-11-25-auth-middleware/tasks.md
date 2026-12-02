# Tasks

## 1. Implementación del Middleware de Autenticación

- [x] 1.1 Crear el archivo `src/middlewares/authMiddleware.js` implementando `authenticateToken` con extracción de cabecera `Authorization: Bearer <token>`, validación de firma y expiración con `verifyToken`, comprobación de persistencia con `findUserById`, inyección de contexto en `req.user` y continuación con `next()`, envuelto en `asyncHandler` y exportado mediante ES Modules.

## 2. Pruebas Automatizadas y Verificación de Seguridad

- [x] 2.1 Crear la suite de pruebas `tests/authMiddleware.test.js` montando una ruta protegida de prueba en Express y validando con Supertest: acceso exitoso con token Bearer válido (verificando `req.user.id`), rechazo por cabecera ausente (401), rechazo por formato inválido (401), rechazo por token expirado/adulterado (401) y rechazo por usuario eliminado/inexistente en base de datos (401).
- [x] 2.2 Actualizar el script `test` en `package.json` para incluir `tests/authMiddleware.test.js` y ejecutar `npm test` verificando la ejecución exitosa de la suite completa al 100%.
