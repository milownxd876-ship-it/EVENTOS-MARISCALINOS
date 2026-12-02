# Design

## Context

El sistema ya cuenta con el esquema de tablas en SQLite3 (`users`, `posts`, `friends`) definido en [src/config/initDb.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/config/initDb.js) y la conexión única compartida en [src/config/database.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/config/database.js). Este diseño especifica la capa de acceso a datos para publicaciones (`src/models/postModel.js`) asegurando máxima protección de privacidad mediante sentencias preparadas. Véase [proposal.md](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/openspec/changes/post-model/proposal.md).

## Goals / Non-Goals

**Goals:**
- Implementar `src/models/postModel.js` desacoplado, aplicando el Principio de Responsabilidad Única (SRP).
- Filtrar la visibilidad de publicaciones (`PUBLIC`, `FRIENDS`, `PRIVATE`) directamente en el motor SQL de SQLite3 mediante una cláusula WHERE compuesta.
- Prevenir vulnerabilidades de Inyección SQL utilizando sentencias preparadas (`db.prepare(...)`) con parámetros de enlace `?`.
- Proveer métodos para creación (`createPost`), consulta de feed filtrado (`getVisiblePostsForUser`), búsqueda individual (`findPostById`) y eliminación (`deletePostById`).
- Entregar en las consultas del feed e inserciones el nombre del autor (`author_name`) mediante `JOIN` con la tabla `users`.

**Non-Goals:**
- Exposición de endpoints HTTP o middleware de Express (pertenecen a controladores y rutas).
- Paginación basada en cursores o scroll infinito (el ordenamiento cronológico descendente satisface el alcance del MVP).
- Procesamiento de archivos adjuntos o imágenes en publicaciones (texto plano delimitado para el MVP).

## Decisions

### 1. Filtrado de privacidad en base de datos vs filtrado en memoria
- **Decisión:** Ejecutar el filtro de visibilidad íntegramente en la consulta SQL del feed utilizando la condición:
  ```sql
  WHERE posts.visibility = 'PUBLIC'
     OR posts.user_id = ?
     OR (
       posts.visibility = 'FRIENDS' 
       AND posts.user_id IN (
         SELECT friend_id FROM friends WHERE user_id = ? AND status = 'ACCEPTED'
       )
     )
  ```
- **Razón:** Garantiza que los registros no autorizados nunca viajen a la memoria del proceso de Node.js, reduciendo consumo de CPU y evitando fugas de información.
- **Alternativas consideradas:** Cargar todas las publicaciones en memoria y filtrar con arreglos de JavaScript; descartado por ineficiencia y riesgo de seguridad.

### 2. Recuperación inmediata del autor en la inserción
- **Decisión:** Al invocar `createPost`, ejecutar el `INSERT` y seguidamente recuperar el registro insertado mediante `lastInsertRowid` haciendo `JOIN` con `users` para retornar `author_name`.
- **Razón:** Facilita que el controlador o cliente que emite la publicación reciba inmediatamente el objeto enriquecido para actualizar el feed sin requerir peticiones HTTP adicionales.

### 3. Validación defensiva de visibilidad
- **Decisión:** Validar que el parámetro `visibility` pertenezca a `['PUBLIC', 'FRIENDS', 'PRIVATE']`, asignando `'PUBLIC'` como valor por defecto si no se especifica.
- **Razón:** Se alinea con la restricción `CHECK(visibility IN ('PUBLIC', 'FRIENDS', 'PRIVATE'))` declarada en SQLite3, evitando fallos en tiempo de ejecución.

## Risks / Trade-offs

- **[Riesgo: Eliminación de publicaciones ajenas si se llama directamente al modelo]** → *Mitigación:* Se provee `findPostById(postId)` para que la capa de controladores verifique estrictamente la propiedad (`post.user_id === req.user.id`) antes de ejecutar `deletePostById(postId)` (RN-03).
- **[Riesgo: Parámetros undefined en sentencias preparadas de SQLite]** → *Mitigación:* Validación previa de identificadores numéricos (`Number(requesterUserId)`) antes de ejecutar `stmt.all(...)`.
