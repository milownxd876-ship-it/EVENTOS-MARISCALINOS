# Proposal

## Why

Para cumplir estrictamente con el Principio de Responsabilidad Única (SRP) y separar la capa de enrutamiento HTTP de la lógica de control y persistencia, el sistema requiere un módulo enrutador dedicado (`src/routes/authRoutes.js`). Este enrutador expone de manera declarativa y centralizada los endpoints REST públicos de registro e inicio de sesión para su integración en la API bajo el prefijo `/api/v1/auth`.

## What Changes

- Creación del archivo `src/routes/authRoutes.js` instanciando `express.Router()`.
- Importación de los controladores `register` y `login` desde `src/controllers/authController.js`.
- Definición de los endpoints públicos:
  - `POST /register`: Mapeo directo al controlador `register` (expuesto globalmente como `/api/v1/auth/register`).
  - `POST /login`: Mapeo directo al controlador `login` (expuesto globalmente como `/api/v1/auth/login`).
- Garantía de ausencia de lógica de negocio o acceso a base de datos dentro del archivo de rutas.
- Exportación del router en formato estándar ES Modules (`export default router; export { router }`).
- Creación de suite de pruebas automatizadas en `tests/authRoutes.test.js` para verificar el enrutamiento HTTP y las respuestas correspondientes.

## Capabilities

### New Capabilities
- `auth-routing`: Definición y exposición modular de endpoints RESTful públicos para flujos de autenticación de usuarios.

### Modified Capabilities
- *(Ninguna; se establece el enrutador modular en la arquitectura `src/` del sistema).*

## Impact

- **Rutas:** Nuevo archivo `src/routes/authRoutes.js`.
- **Controladores:** Consumo de `src/controllers/authController.js`.
- **Integración:** Base para ser montado en `app.js` mediante `app.use('/api/v1/auth', authRoutes)`.
- **Pruebas:** Archivo de prueba de integración `tests/authRoutes.test.js`.
