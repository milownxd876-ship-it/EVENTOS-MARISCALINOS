# Design

## Context

El sistema ya cuenta con el middleware de control de acceso [src/middlewares/authMiddleware.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/middlewares/authMiddleware.js) y el controlador [src/controllers/postController.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/controllers/postController.js). Este diseño establece la arquitectura declarativa de [src/routes/postRoutes.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/routes/postRoutes.js) bajo el Principio de Responsabilidad Única (SRP). Véase [proposal.md](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/openspec/changes/post-routes/proposal.md).

## Goals / Non-Goals

**Goals:**
- Mapear exclusivamente los endpoints RESTful para publicaciones hacia sus respectivos controladores sin incluir lógica de negocio ni consultas a SQLite3.
- Aplicar de forma universal el middleware `authenticateToken` mediante `router.use(authenticateToken)` (RN-02).
- Definir de manera canónica los endpoints:
  - `POST /` (al montarse en `/api/v1/posts` expone `POST /api/v1/posts`) → `createNewPost`.
  - `GET /` (expone `GET /api/v1/posts`) → `getFeed`.
  - `DELETE /:id` (expone `DELETE /api/v1/posts/:id`) → `removePost`.
- Exportar el enrutador de forma dual (nombrada y por defecto) para facilitar su importación en `app.js`.

**Non-Goals:**
- Definir rutas públicas para publicaciones (todas las operaciones de estados requieren sesión activa de estudiante o docente en el MVP).
- Lógica de persistencia o verificación de propiedad (gestionada por el controlador y el modelo).

## Decisions

### 1. Aplicación global de `authenticateToken`
- **Decisión:** Ejecutar `router.use(authenticateToken)` inmediatamente después de instanciar `express.Router()`.
- **Razón:** Garantiza que no exista ninguna ruta de publicaciones vulnerable a accesos anónimos, cumpliendo la regla de acceso restringido (RN-02).
- **Alternativas consideradas:** Asignar el middleware en cada método individualmente; descartado para evitar omisiones accidentales.

### 2. Agrupación idiomática de endpoints en la raíz con `router.route('/')`
- **Decisión:** Configurar la ruta raíz del recurso agrupando `GET` y `POST`:
  ```javascript
  router.route('/')
    .get(getFeed)
    .post(createNewPost);
  ```
- **Razón:** Mejora la legibilidad del código, reduce duplicación de rutas y sigue el estándar idiomático de Express.js.

### 3. Exposición de eliminación parametrizada (`DELETE /:id`)
- **Decisión:** Definir `router.delete('/:id', removePost)`.
- **Razón:** Cumple con la semántica pura RESTful: el verbo DELETE sobre la URI del recurso identifica inequívocamente la publicación a eliminar.

## Risks / Trade-offs

- **[Riesgo: Exposición de contenido sin autenticación]** → *Mitigación:* Pruebas de integración HTTP en `tests/postRoutes.test.js` que envían peticiones sin token verificando el rechazo con código 401 en todas las rutas.
- **[Riesgo: Eliminación de publicaciones ajenas a través de la ruta DELETE]** → *Mitigación:* El controlador asociado (`removePost`) valida estrictamente `post.user_id === req.user.id` (RN-03), retornando 403 Forbidden.
