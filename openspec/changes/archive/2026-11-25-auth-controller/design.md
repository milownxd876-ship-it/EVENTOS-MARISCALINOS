# Design

## Context

El backend de Eventos Mariscalinos utiliza Node.js con Express bajo el estándar ES Modules (`"type": "module"`). La persistencia local y de pruebas se gestiona mediante SQLite3 (`src/config/database.js`), cuyo esquema inicializado (`src/config/initDb.js`) define la tabla `users` con las columnas `id`, `full_name`, `email`, `password_hash` y `created_at`. Ya se encuentran disponibles las utilidades de hashing (`src/utils/hash.js`), generación de tokens JWT (`src/utils/token.js`) y la clase de excepciones operacionales (`src/utils/AppError.js`). Véase `proposal.md` para la motivación y `specs/user-auth/spec.md` para las especificaciones funcionales y escenarios de prueba.

## Goals / Non-Goals

**Goals:**
- Implementar `src/controllers/authController.js` bajo el principio de responsabilidad única (SRP), desacoplando la capa HTTP del acceso directo a la base de datos y la criptografía.
- Desarrollar la función de registro (`register`) validando presencia de datos, formato de email, longitud mínima de contraseña (>= 8 caracteres), unicidad de correo (RN-01) y hashing seguro (RNF-01).
- Desarrollar la función de inicio de sesión (`login`) validando credenciales de forma opaca (código 401 sin enumeración de usuarios) y emitiendo tokens JWT (`generateToken`).
- Proveer los helpers arquitectónicos requeridos: `asyncHandler` (`src/utils/asyncHandler.js`), `sendSuccess` (`src/utils/response.js`) y la capa de acceso a datos `userModel.js` (`src/models/userModel.js`).
- Estandarizar las respuestas exitosas bajo el formato JSON unificado `{ status: "success", data: { ... } }`.

**Non-Goals:**
- Implementación de flujos de recuperación de contraseña o doble factor de autenticación (2FA).
- Tablas de revocación de tokens o rotación de refresh tokens en base de datos.
- Middlewares de autorización o control de roles en rutas (serán cubiertos en su respectivo módulo `authMiddleware.js`).

## Decisions

### 1. Desacoplamiento de Persistencia con `userModel.js`
- **Decisión:** Implementar las operaciones sobre SQLite (`findUserByEmail(email)` e `createUser({ fullName, email, passwordHash })`) en un módulo independiente `src/models/userModel.js` que interactúe con la instancia `db` de `src/config/database.js`.
- **Razón:** Mantiene el controlador enfocado exclusivamente en la orquestación HTTP y la lógica de negocio (SRP), facilitando las pruebas unitarias y mocks.
- **Alternativas consideradas:** Ejecutar consultas SQL directas en `authController.js`; descartado por violar la separación de responsabilidades y acoplar el controlador a sentencias DML de SQLite.

### 2. Delegación de Errores con `asyncHandler` y `AppError`
- **Decisión:** Envolver las funciones del controlador con una función de orden superior `asyncHandler(fn)` que capture cualquier promesa rechazada o excepción lanzada y la reenvíe a `next(error)`.
- **Razón:** Elimina la repetición de bloques `try...catch` manuales en cada controlador y garantiza que las instancias de `AppError` alcancen el middleware central de manejo de errores de Express.

### 3. Estandarización de Respuestas con `sendSuccess`
- **Decisión:** Crear `sendSuccess(res, statusCode, data)` en `src/utils/response.js` que devuelva `{ status: "success", data }` con el código HTTP correspondiente (201 en registro, 200 en login).
- **Razón:** Consistencia en la estructura de datos consumida por los clientes web y móviles del colegio.

### 4. Seguridad en Login: Prevención de Enumeración de Cuentas
- **Decisión:** Si el usuario no existe en la base de datos o si `comparePassword` retorna `false`, lanzar un `AppError('Credenciales inválidas', 401)`.
- **Razón:** Prevenir que atacantes determinen si un correo electrónico está registrado en la plataforma mediante discrepancias en los mensajes de error.

### 5. Exclusión de Datos Sensibles en las Respuestas
- **Decisión:** Extraer y omitir explícitamente `password_hash` del objeto retornado tanto en `register` como en `login`, devolviendo únicamente `{ id, fullName, email, created_at }`.
- **Razón:** Garantizar que los hashes de contraseña nunca viajen en las respuestas HTTP al cliente.

## Risks / Trade-offs

- **[Riesgo: Respuestas asíncronas de SQLite3 basadas en callbacks]** → **Mitigación:** Envolver las llamadas a `db.get` y `db.run` en promesas nativas dentro de `userModel.js` para permitir un consumo fluido con `async/await`.
- **[Riesgo: Duplicidad de cuentas concurrentes (Race Conditions)]** → **Mitigación:** Además de la verificación preventiva en `findUserByEmail`, la tabla `users` cuenta con la restricción `UNIQUE(email)` a nivel de base de datos; si ocurre una colisión concurrente, capturar el código `SQLITE_CONSTRAINT` y traducirlo a `AppError(409)`.
- **[Riesgo: Longitud o formato de contraseña no validado]** → **Mitigación:** Validación preventiva de `password.length >= 8` antes de invocar `hashPassword`.

## Migration Plan

1. Crear helpers `src/utils/asyncHandler.js` y `src/utils/response.js`.
2. Crear modelo de datos `src/models/userModel.js` adaptado a la conexión SQLite `src/config/database.js`.
3. Crear controlador `src/controllers/authController.js` con las acciones `register` y `login`.
4. Crear suite de pruebas `tests/authController.test.js` y verificar con `node --test`.
5. El cambio es puramente aditivo y modular en la estructura de código `src/`.
