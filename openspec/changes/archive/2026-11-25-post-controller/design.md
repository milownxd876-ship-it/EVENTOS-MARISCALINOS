# Design

## Context

El sistema cuenta con el modelo de datos [src/models/postModel.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/models/postModel.js) para interactuar con SQLite3, el middleware de autenticación [src/middlewares/authMiddleware.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/middlewares/authMiddleware.js) que inyecta `req.user`, y los helpers homogéneos `AppError`, `sendSuccess` y `asyncHandler`. Este diseño define la capa controladora [src/controllers/postController.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/controllers/postController.js) bajo el Principio de Responsabilidad Única (SRP). Véase [proposal.md](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/openspec/changes/post-controller/proposal.md).

## Goals / Non-Goals

**Goals:**
- Implementar `src/controllers/postController.js` desacoplado, exponiendo las operaciones `createNewPost`, `getFeed` y `removePost`.
- Validar las entradas de usuario (`content` de 1 a 1000 caracteres, y `visibility` perteneciente a `['PUBLIC', 'FRIENDS', 'PRIVATE']`).
- Implementar el control estricto de propiedad (RN-03) en `removePost`: denegar con código HTTP 403 Forbidden si el solicitante no es el autor de la publicación.
- Responder de forma estandarizada bajo el contrato `{ status: "success", data: ... }` mediante `sendSuccess`.
- Capturar excepciones y delegarlas automáticamente al middleware global mediante `asyncHandler`.

**Non-Goals:**
- Configuración de rutas y endpoints HTTP (se gestionará en su respectivo enrutador).
- Paginación avanzada o carga de archivos multimedia.
- Likes o comentarios sobre publicaciones (fuera del alcance delimitado para el MVP).

## Decisions

### 1. Constante global de visibilidad en UPPER_SNAKE_CASE
- **Decisión:** Definir a nivel de módulo `const ALLOWED_VISIBILITIES = ['PUBLIC', 'FRIENDS', 'PRIVATE'];`.
- **Razón:** Establece una fuente única de verdad para la validación de visibilidad previa a la persistencia. Si no se envía el campo, se asigna `'PUBLIC'` por defecto.

### 2. Orden de verificación en eliminación (404 antes de 403)
- **Decisión:** En `removePost`, primero consultar `findPostById(postId)`. Si el recurso no existe, responder 404 Not Found. Si existe, comparar `post.user_id !== req.user.id`: en caso de discrepancia, emitir 403 Forbidden.
- **Razón:** Respeta la semántica estándar de APIs RESTful: no se puede evaluar el permiso sobre un recurso inexistente.

### 3. Validación de contenido sin dependencias externas
- **Decisión:** Comprobar que `typeof content === 'string'`, aplicar `.trim()` y verificar que su longitud se encuentre en el rango $[1, 1000]$.
- **Razón:** Mantiene el proyecto ligero y sin dependencias externas innecesarias, previniendo publicaciones vacías o textos desmedidos.

## Risks / Trade-offs

- **[Riesgo: Eliminación no autorizada de publicaciones ajenas]** → *Mitigación:* Comparación estricta de tipos numéricos `Number(post.user_id) !== Number(req.user.id)` lanzando `AppError('No tienes permiso para eliminar esta publicación.', 403)`.
- **[Riesgo: Identificadores no numéricos en req.params.id]** → *Mitigación:* Validación previa `!Number.isInteger(Number(id)) || Number(id) <= 0` retornando `AppError('Identificador de publicación inválido.', 400)`.
