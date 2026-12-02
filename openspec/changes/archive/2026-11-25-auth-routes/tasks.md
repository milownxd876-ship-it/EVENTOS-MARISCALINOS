# Tasks

## 1. Implementación del Enrutador de Autenticación

- [x] 1.1 Crear el archivo `src/routes/authRoutes.js` instanciando `express.Router()`, mapeando `POST /register` a `register` y `POST /login` a `login` desde `src/controllers/authController.js`, respetando el principio de responsabilidad única (SRP) y exportándolo mediante ES Modules.

## 2. Pruebas Automatizadas y Verificación de Rutas

- [x] 2.1 Crear la suite de pruebas `tests/authRoutes.test.js` montando el enrutador en una aplicación Express bajo el prefijo `/api/v1/auth`, verificando con Supertest que `POST /api/v1/auth/register` (201) y `POST /api/v1/auth/login` (200) respondan correctamente ante peticiones HTTP válidas y deleguen adecuadamente los errores de validación.
- [x] 2.2 Actualizar el script `test` en `package.json` para incluir `tests/authRoutes.test.js` y ejecutar `npm test` verificando la ejecución exitosa de la suite completa.
