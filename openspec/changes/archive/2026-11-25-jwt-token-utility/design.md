# Design

## Context

El backend de Eventos Mariscalinos está construido sobre Node.js configurado con ES Modules (`"type": "module"` en `package.json`). Para asegurar sesiones sin estado entre el cliente y el servidor, se emplea JSON Web Tokens (`jsonwebtoken`). Las credenciales y claves criptográficas se gestionan vía variables de entorno cargadas con `dotenv`. Véase `proposal.md` para la motivación y `specs/jwt-auth/spec.md` para los requerimientos funcionales detallados.

## Goals / Non-Goals

**Goals:**
- Centralizar la emisión y validación de tokens JWT en `src/utils/token.js`.
- Proveer una clase base de errores operacionales `AppError` (`src/utils/AppError.js`) con soporte de código HTTP y mensaje descriptivo.
- Transformar errores de verificación de JWT (`TokenExpiredError`, `JsonWebTokenError`) en instancias controladas de `AppError` con status HTTP 401.
- Validar obligatoriamente la presencia de `id` o `userId` y `email` en la creación del payload.
- Soportar expiración configurable mediante `process.env.JWT_EXPIRES_IN` con valor por defecto de `'24h'`.

**Non-Goals:**
- Implementar el middleware de Express `authMiddleware.js` (será abordado en el siguiente paso/prompt).
- Gestión de listas negras de tokens o mecanismos de refresco (Refresh Tokens en base de datos).
- Cifrado asimétrico (RS256); se utilizará firma simétrica HMAC SHA256 mediante clave secreta compartida.

## Decisions

### 1. Creación de `AppError` como clase centralizada de excepciones
- **Decisión:** Implementar `src/utils/AppError.js` extendiendo de `Error`, asignando `statusCode` (por defecto 500) y marcando `isOperational = true`.
- **Razón:** Permite que `verifyToken` lance errores homogéneos comprensibles por los middleware de manejo de errores de Express sin acoplar la utilidad directamente a Express.
- **Alternativas consideradas:** Retornar objetos `{ valid: false, error }` o lanzar errores genéricos de Node.js `new Error()`; descartado porque requeriría inspección de cadenas de texto y perdería el código HTTP semántico.

### 2. Gestión estricta de `JWT_SECRET` y fallback en desarrollo
- **Decisión:** Leer `JWT_SECRET` desde `process.env.JWT_SECRET`. Si el entorno es `production` y no está definido, abortar o lanzar un error crítico. En entornos de test/desarrollo, permitir una clave por defecto si no se definió para evitar fricción en pipelines rápidos, o advertir explícitamente.
- **Razón:** Prevenir vulnerabilidades de seguridad donde tokens de producción se firmen con claves vacías o predecibles.

### 3. Estandarización de claims en el payload
- **Decisión:** Asegurar que `generateToken` acepte un objeto que contenga `{ id, email }` o `{ userId, email }`, validando explícitamente ambos campos antes de invocar `jwt.sign`.
- **Razón:** Garantizar que los consumidores posteriores (middlewares y controladores) cuenten siempre con la identidad del solicitante sin inconsistencias de claves.

### 4. Uso estricto de ES Modules y estándares de código
- **Decisión:** Usar `export { generateToken, verifyToken }`, variables declaradas exclusivamente con `const`, constantes en `UPPER_SNAKE_CASE` y funciones en `camelCase`.
- **Razón:** Consistencia arquitectónica con el resto del proyecto (`src/config/database.js`, `src/utils/hash.js`).

## Risks / Trade-offs

- **[Riesgo: Ausencia de `JWT_SECRET` en producción]** → **Mitigación:** Validación inmediata al inicializar el módulo o antes de firmar/verificar; lanzar excepción crítica impidiendo el arranque inseguro.
- **[Riesgo: Formato inesperado de payload]** → **Mitigación:** Validación preventiva de tipos y campos obligatorios en `generateToken(payload)`.
- **[Riesgo: Expiración prematura o prolongada]** → **Mitigación:** Valor por defecto de `24h` configurable mediante `process.env.JWT_EXPIRES_IN`.

## Migration Plan

1. Crear `src/utils/AppError.js`.
2. Crear `src/utils/token.js`.
3. Crear suite de pruebas `tests/token.test.js` y ejecutar `npm test`.
4. El cambio es puramente aditivo y no altera tablas de base de datos ni endpoints existentes.
