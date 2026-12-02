# Tasks

## 1. Implementación del Enrutador de Publicaciones (src/routes/postRoutes.js)

- [x] 1.1 Crear `src/routes/postRoutes.js` aplicando `express.Router()`, protección global mediante `router.use(authenticateToken)` (RN-02) e importación de controladores desde `src/controllers/postController.js`.
- [x] 1.2 Definir los endpoints REST en `src/routes/postRoutes.js` agrupando la raíz con `router.route('/')` para `POST /` (`createNewPost`) y `GET /` (`getFeed`), y configurando `DELETE /:id` (`removePost`), exportando el router de forma nombrada y por defecto.

## 2. Pruebas Automatizadas y Verificación de Integración

- [x] 2.1 Crear la suite de pruebas en `tests/postRoutes.test.js` con `node:test` y `supertest`, verificando la estructura del router (SRP), el rechazo con código HTTP 401 ante peticiones sin token en todas las rutas, la creación exitosa (201), la consulta del feed (200) y la eliminación de publicaciones con control de propiedad (200 para el autor y 403 para ajenos).
- [x] 2.2 Actualizar el script `test` en `package.json` para incluir `tests/postRoutes.test.js` y ejecutar `npm test` verificando que el 100% de la suite de pruebas pase satisfactoriamente.
