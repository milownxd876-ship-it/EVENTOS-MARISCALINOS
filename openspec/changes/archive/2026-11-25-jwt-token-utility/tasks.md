# Tasks

## 1. Clase de error operacional AppError

- [x] 1.1 Crear `src/utils/AppError.js` extendiendo la clase nativa `Error` con atributos `statusCode` (por defecto 500) y `isOperational = true`, y verificar su instanciación y exportación correcta en ES Modules.

## 2. Módulo utilitario de tokens JWT

- [x] 2.1 Crear `src/utils/token.js` con lectura y validación de `JWT_SECRET` y `TOKEN_EXPIRATION` (`process.env.JWT_EXPIRES_IN || '24h'`), e implementar `generateToken(payload)` con validación de campos obligatorios (`id` o `userId` y `email`), firmando con `jwt.sign`.
- [x] 2.2 Implementar en `src/utils/token.js` la función `verifyToken(token)` mediante `jwt.verify` encapsulada en `try...catch`, transformando `TokenExpiredError` y `JsonWebTokenError` en instancias de `AppError` con código HTTP 401 y mensaje descriptivo, exportando ambas funciones mediante ES Modules.

## 3. Pruebas unitarias automatizadas y verificación

- [x] 3.1 Crear la suite de pruebas unitarias `tests/token.test.js` utilizando el ejecutor nativo `node:test` y `node:assert`, validando la firma y decodificación de tokens válidos, el rechazo por payload inválido y el lanzamiento de `AppError` con status 401 para tokens expirados e inválidos.
- [x] 3.2 Actualizar el comando `test` en `package.json` para incluir `tests/token.test.js` y ejecutar `npm test` verificando que todas las pruebas pasen satisfactoriamente.
