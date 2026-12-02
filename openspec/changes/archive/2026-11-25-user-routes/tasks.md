# Tasks

## 1. Implementación del Enrutador de Usuarios (src/routes/userRoutes.js)

- [x] 1.1 Crear `src/routes/userRoutes.js` aplicando `express.Router()`, protección global mediante `router.use(authenticateToken)` (RN-02) e importación de controladores desde `src/controllers/userController.js`.
- [x] 1.2 Definir los endpoints REST en `src/routes/userRoutes.js` respetando el orden estricto de resolución (rutas estáticas `/me` y `/search` antes de la ruta parametrizada `/:id`), mapeando `GET /me`, `PUT /me`, `PATCH /me`, `GET /search`, `GET /:id`, `POST /:id/friends` y `POST /friends/:id`, exportando el router de forma nombrada y por defecto.

## 2. Pruebas Automatizadas y Verificación de Integración

- [x] 2.1 Crear la suite de pruebas en `tests/userRoutes.test.js` con `node:test` y `supertest`, verificando la estructura del router (SRP), el rechazo con código HTTP 401 ante peticiones sin token, la correcta resolución de `/me` y `/search` sin colisiones con `/:id`, y las respuestas exitosas con token válido.
- [x] 2.2 Actualizar el script `test` en `package.json` para incluir `tests/userRoutes.test.js` y ejecutar `npm test` verificando que el 100% de la suite de pruebas pase satisfactoriamente.
