# Design

## Context

El sistema cuenta con un modelo de persistencia robusto en [src/models/userModel.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/models/userModel.js) con consultas preparadas contra SQLite3, un middleware de autenticación [src/middlewares/authMiddleware.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/middlewares/authMiddleware.js) que inyecta la identidad en `req.user`, y utilidades homogéneas para respuestas (`sendSuccess`), errores (`AppError`) y manejo asíncrono (`asyncHandler`). Véase [proposal.md](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/openspec/changes/user-controller/proposal.md).

## Goals / Non-Goals

**Goals:**
- Desarrollar `src/controllers/userController.js` desacoplado, aplicando el Principio de Responsabilidad Única (SRP) para la gestión de perfiles, búsquedas y amistades.
- Garantizar la regla de propiedad de modificación (RN-03), asegurando que `updateMyProfile` modifique únicamente la cuenta del usuario autenticado (`req.user.id`).
- Aplicar políticas estrictas de privacidad: ocultar `email` y omitir `password_hash` en consultas de perfiles públicos ajenos y en resultados de búsqueda.
- Validar rigurosamente los parámetros de entrada (`id`, `fullName`, `friendId`, `q`) sin dependencias externas pesadas.
- Estandarizar todas las salidas HTTP bajo el formato JSON `{ status: "success", data: { ... } }`.

**Non-Goals:**
- Definir el enrutador HTTP de usuarios (se abordará en su respectivo cambio de rutas).
- Carga de imágenes de avatar o archivos multimedia (fuera del alcance MVP).
- Flujo complejo de solicitudes pendientes de amistad (el MVP adopta conexión directa `ACCEPTED` para simplificar la interacción escolar).

## Decisions

### 1. Validación de contratos en el controlador sin dependencias adicionales
- **Decisión:** Validar tipos, longitudes mínimas y presencia de campos (`fullName.trim().length >= 3`, `Number.isInteger(Number(id)) > 0`) directamente en los métodos del controlador mediante condicionales claros y lanzamiento de `AppError(..., 400)`.
- **Razón:** Mantiene el proyecto ligero y sin dependencias externas (como Joi o Zod), en concordancia con la arquitectura del sistema.
- **Alternativas consideradas:** Librerías de esquemas descartadas para no introducir dependencias ajenas al stack nativo de Node.js.

### 2. Sanitización dinámica de datos según la identidad del solicitante
- **Decisión:** En `getUserProfileById`, comparar el identificador solicitado con `req.user?.id`. Si coinciden, retornar el perfil completo (`id`, `fullName`, `email`, `created_at`). Si difieren, estructurar un objeto público que excluye deliberadamente el campo `email`.
- **Razón:** Previene la fuga de correos institucionales entre estudiantes cuando exploran perfiles de otros compañeros, protegiendo la privacidad de los menores.
- **Alternativas consideradas:** Crear dos métodos totalmente inconexos en el modelo; se prefirió la sanitización en la capa de presentación/controlador, ya que `userModel.findUserById` ya excluye `password_hash`.

### 3. Manejo de búsquedas vacías y límites de resultados
- **Decisión:** En `searchUsers`, si el parámetro `req.query.q` está ausente o compuesto únicamente de espacios en blanco, devolver inmediatamente una lista vacía `[]` con código 200 OK mediante `sendSuccess`, sin ejecutar consultas a la base de datos.
- **Razón:** Optimiza recursos de base de datos y previene escaneos masivos no intencionados de la tabla de usuarios.

### 4. Conexión de amistad idempotente y validación de existencia previa
- **Decisión:** `connectFriend` verifica primero que `friendId !== req.user.id` (error 400), consulta `findUserById(friendId)` para verificar su existencia (error 404), e invoca `addFriend(req.user.id, friendId)`, retornando 201 Created.
- **Razón:** Asegura integridad semántica en la red de contactos escolares antes de habilitar la visibilidad de publicaciones tipo `FRIENDS`.

## Risks / Trade-offs

- **[Riesgo: Exposición accidental del correo en perfiles ajenos]** → *Mitigación:* Construcción explícita de un objeto literal `{ id, fullName, created_at }` en lugar de utilizar `delete` sobre el objeto devuelto por el modelo.
- **[Riesgo: Intentos de auto-vinculación en amistades]** → *Mitigación:* Validación estricta `Number(friendId) === Number(req.user.id)` lanzando `AppError('No puedes agregarte a ti mismo como contacto.', 400)`.
- **[Riesgo: Inyección de IDs no numéricos en parámetros de ruta]** → *Mitigación:* Conversión y verificación con `Number.isInteger(Number(param))` y comprobación de valor mayor a 0.
