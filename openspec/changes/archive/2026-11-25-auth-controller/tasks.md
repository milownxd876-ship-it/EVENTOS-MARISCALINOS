# Tasks

## 1. Helpers de Arquitectura y Capa de Datos

- [x] 1.1 Crear `src/utils/asyncHandler.js` para delegación automática de errores asíncronos y `src/utils/response.js` (`sendSuccess`) para respuestas JSON estandarizadas `{ status: "success", data }`, verificando su exportación e integración en ES Modules.
- [x] 1.2 Crear el modelo de datos `src/models/userModel.js` implementando `findUserByEmail(email)` y `createUser({ fullName, email, passwordHash })` mediante promesas sobre la base de datos SQLite (`src/config/database.js`), verificando consultas e inserciones limpias.

## 2. Controlador de Autenticación (authController.js)

- [x] 2.1 Implementar la función `register` en `src/controllers/authController.js` con extracción de `req.body`, validación estricta de campos (formato de correo y contraseña >= 8 caracteres con AppError 400), regla de unicidad de cuenta (RN-01 con AppError 409), hashing seguro de contraseña (`hashPassword`) y respuesta HTTP 201 Created sin exponer `password_hash`.
- [x] 2.2 Implementar la función `login` en `src/controllers/authController.js` con validación de presencia (AppError 400), verificación opaca de credenciales mediante `comparePassword` (AppError 401 genérico ante usuario inexistente o contraseña errónea), emisión de token JWT con `generateToken` y respuesta HTTP 200 OK con datos públicos.

## 3. Pruebas Automatizadas y Verificación

- [x] 3.1 Crear la suite de pruebas `tests/authController.test.js` con `node:test` y `node:assert`, validando el flujo completo de registro e inicio de sesión, casos límite de validación, manejo de duplicados (409), credenciales inválidas (401) y verificación de la estructura JSON.
- [x] 3.2 Actualizar el comando `test` en `package.json` para incluir `tests/authController.test.js` y ejecutar `npm test` verificando que todas las pruebas pasen satisfactoriamente.
