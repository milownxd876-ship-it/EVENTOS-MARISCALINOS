# Proposal

## Why

El sistema requiere un controlador desacoplado (`src/controllers/authController.js`) que asuma la responsabilidad única (SRP) de procesar las solicitudes HTTP de registro e inicio de sesión. Es fundamental garantizar la validación rigurosa de entradas, el cumplimiento de las reglas de negocio de unicidad de cuentas (RN-01), la seguridad criptográfica de credenciales (RNF-01) y la entrega de respuestas JSON consistentes y tokens de sesión JWT (RF-02).

## What Changes

- Creación del módulo controlador `src/controllers/authController.js` implementando las funciones asíncronas `register` y `login`.
- Integración con el modelo de datos `src/models/userModel.js` para la búsqueda por email (`findUserByEmail`) y persistencia del nuevo usuario (`createUser`) en la base de datos SQLite.
- Integración con las utilidades criptográficas existentes: `src/utils/hash.js` (`hashPassword`, `comparePassword`) y `src/utils/token.js` (`generateToken`).
- Implementación y/o provisión de helpers estandarizados de manejo de peticiones: `AppError` (`src/utils/AppError.js`), `sendSuccess` (`src/utils/response.js`) y `asyncHandler` (`src/utils/asyncHandler.js`).
- Flujo de Registro (`register` - RF-01, RN-01, RNF-01):
  - Extracción y validación de `fullName`, `email` y `password` (longitud mínima de 8 caracteres y formato de email válido; error 400 si falla).
  - Validación de unicidad de cuenta (RN-01): lanzamiento de `AppError(409)` si el email ya existe.
  - Hashing seguro de la contraseña mediante `hashPassword(password)`.
  - Inserción y respuesta HTTP 201 Created con formato unificado `{ status: "success", data: { user } }` omitiendo `password_hash`.
- Flujo de Inicio de Sesión (`login` - RF-02):
  - Extracción y validación de presencia de `email` y `password` (error 400 si falta alguno).
  - Consulta de usuario y verificación de credenciales con `comparePassword`: lanzamiento de `AppError(401)` genérico ("Credenciales inválidas") si no existe o no coincide.
  - Emisión de token de sesión con `generateToken({ userId: user.id, email: user.email })`.
  - Respuesta HTTP 200 OK con token y datos públicos del usuario.
- Creación de pruebas automatizadas en `tests/authController.test.js` para asegurar cobertura de casos exitosos y manejo de excepciones.

## Capabilities

### New Capabilities
- `user-auth`: Gestión de endpoints y controladores para el registro y autenticación de usuarios con emisión de tokens de sesión JWT y respuestas estandarizadas.

### Modified Capabilities
- *(Ninguna; se establece el controlador modular en la arquitectura `src/` del sistema).*

## Impact

- **Controladores:** Nuevo archivo `src/controllers/authController.js`.
- **Modelos y Helpers:** `src/models/userModel.js`, `src/utils/response.js` y `src/utils/asyncHandler.js`.
- **Utilidades existentes:** Consumo directo de `src/utils/hash.js`, `src/utils/token.js` y `src/utils/AppError.js`.
- **Base de datos:** Operaciones contra la tabla `users` en SQLite configurada en `src/config/database.js`.
- **Pruebas:** Suite de validación en `tests/authController.test.js`.
