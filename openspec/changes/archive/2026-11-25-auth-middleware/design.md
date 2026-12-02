# Design

## Context

El sistema cuenta con utilidades para la emisión y verificación de JWT (`src/utils/token.js`), persistencia de usuarios en SQLite3 (`src/models/userModel.js`), captura de errores asíncronos (`src/utils/asyncHandler.js`) y excepciones estandarizadas (`src/utils/AppError.js`). Para proteger endpoints sensibles contra accesos no autorizados (RN-02), se requiere un middleware reutilizable (`src/middlewares/authMiddleware.js`) que valide la cabecera HTTP `Authorization` e inyecte la identidad del usuario en el objeto `req`. Véase `proposal.md` para la motivación y `specs/access-control/spec.md` para los requerimientos funcionales y escenarios.

## Goals / Non-Goals

**Goals:**
- Implementar el middleware `authenticateToken` en `src/middlewares/authMiddleware.js` envuelto en `asyncHandler`.
- Validar la presencia y sintaxis de la cabecera `Authorization: Bearer <token>`, respondiendo con código HTTP 401 si falta o es inválida.
- Verificar criptográficamente la firma y expiración del token mediante `verifyToken(token)`.
- Confirmar que el usuario persista en la base de datos SQLite mediante `findUserById(decoded.userId)`, impidiendo accesos con tokens de cuentas eliminadas.
- Inyectar el contexto de identidad en `req.user` (`id`, `email`, `fullName`) y ceder el control al siguiente handler con `next()`.

**Non-Goals:**
- Validación de roles específicos o permisos granulares (RBAC como `requireAdmin`), los cuales se implementarán en middlewares complementarios.
- Modificación directa de controladores existentes o alteración del esquema de base de datos.

## Decisions

### 1. Extracción e inspección estricta de la cabecera Bearer
- **Decisión:** Extraer `req.headers.authorization` y verificar que comience con `Bearer ` (con un espacio delimitador) y contenga una cadena de token no vacía.
- **Razón:** Cumplir con el estándar RFC 6750 de OAuth 2.0 y la regla de negocio RN-02, rechazando de inmediato cabeceras vacías, esquemas incorrectos (ej. Basic) o tokens malformados con `AppError('Acceso no autorizado. Token no proporcionado o formato inválido.', 401)`.

### 2. Verificación criptográfica delegada a `verifyToken`
- **Decisión:** Reutilizar la función centralizada `verifyToken(token)` de `src/utils/token.js`.
- **Razón:** Evita duplicar lógica de captura de `TokenExpiredError` y `JsonWebTokenError`, garantizando que ambos lancen homogéneamente `AppError` con status 401.

### 3. Doble factor de validación: Firma de Token + Existencia en Base de Datos
- **Decisión:** Tras decodificar el token, consultar `findUserById(decoded.userId ?? decoded.id)`. Si retorna `null`, lanzar `AppError('El usuario asociado a este token ya no existe.', 401)`.
- **Razón:** Garantizar que si un usuario es dado de baja o eliminado del sistema, sus tokens previamente emitidos queden automáticamente invalidados sin necesidad de esperar a su fecha de expiración.

### 4. Normalización del objeto `req.user`
- **Decisión:** Asignar a `req.user` el objeto `{ id: user.id, email: user.email, fullName: user.full_name, full_name: user.full_name }`.
- **Razón:** Omitir cualquier hash o dato sensible y proveer tanto `fullName` como `full_name` para máxima compatibilidad con los controladores posteriores (`userController.js`, `postController.js`).

## Risks / Trade-offs

- **[Riesgo: Sobrecarga por consulta a base de datos en cada petición protegida]** → **Mitigación:** La consulta `SELECT ... WHERE id = ?` en SQLite3 se ejecuta sobre la clave primaria indexada en memoria local, tomando fracciones de milisegundo (< 1ms).

## Migration Plan

1. Crear el directorio `src/middlewares/` si no existe.
2. Crear `src/middlewares/authMiddleware.js`.
3. Crear suite de pruebas `tests/authMiddleware.test.js` cubriendo peticiones válidas, cabeceras ausentes/malformadas, tokens expirados/adulterados y usuarios inexistentes.
4. Integrar en `package.json` y verificar con `npm test`.
