# Proposal

## Why

El sistema requiere una capa de controladores HTTP desacoplada (`src/controllers/userController.js`) que gestione la consulta y actualización de perfiles personales, la búsqueda de usuarios en la red escolar y la vinculación de contactos (amigos). Es fundamental garantizar el Principio de Responsabilidad Única (SRP), la protección estricta de la privacidad de los estudiantes (ocultando correos y datos sensibles a terceros), el cumplimiento de la regla de propiedad de modificación (RN-03) y la estandarización de respuestas JSON bajo el contrato unificado de la API.

## What Changes

- Creación del controlador `src/controllers/userController.js` implementando las siguientes funciones asíncronas envueltas en `asyncHandler`:
  - `getMyProfile`: Consulta y retorno del perfil completo del usuario autenticado a partir del identificador inyectado en `req.user.id` (200 OK).
  - `updateMyProfile`: Validación de longitud mínima (3 caracteres) del nombre completo (`fullName`) y actualización exclusiva del perfil propio del usuario autenticado (`req.user.id`), impidiendo la modificación de perfiles ajenos (RN-03) (200 OK).
  - `getUserProfileById`: Consulta de un perfil por identificador numérico (`req.params.id`). Si el usuario no existe, emite 404 Not Found. Aplica la regla de privacidad de datos: si el perfil consultado pertenece a un tercero (`id !== req.user.id`), omite estrictamente el correo electrónico (`email`) y cualquier credencial sensible, exponiendo únicamente datos públicos (`id`, `fullName`, `created_at`) (200 OK).
  - `searchUsers`: Búsqueda de usuarios por coincidencia parcial a partir del parámetro de consulta `req.query.q`. Retorna una lista vacía si el término está ausente o vacío, y resultados saneados (sin correos ni credenciales) excluyendo al propio solicitante (200 OK).
  - `connectFriend`: Registro de vínculos de amistad hacia otro usuario (`friendId` en `req.params.id` o `req.body.friendId`). Valida que el contacto exista (404 si no existe), impide auto-vinculación (`friendId !== req.user.id`, 400 Bad Request) y persiste el vínculo en la tabla `friends` para habilitar el control de visibilidad social (201 Created).
- Integración directa con el modelo de persistencia `src/models/userModel.js` (`findUserById`, `updateUserProfile`, `searchUsersByName`, `addFriend`).
- Manejo estandarizado de excepciones mediante `AppError` y respuestas exitosas homogéneas con `sendSuccess`.
- Creación de la suite de pruebas unitarias y de integración en `tests/userController.test.js`.

## Capabilities

### New Capabilities
- `user-profiles`: Gestión de perfiles de usuario, consulta de perfil propio y público con restricciones de privacidad, búsqueda en directorio y vinculación de contactos de amistad.

### Modified Capabilities
- *(Ninguna; se integra el controlador HTTP consumiendo las capacidades de persistencia previamente establecidas).*

## Impact

- **Controladores:** Nuevo módulo `src/controllers/userController.js`.
- **Modelos:** Consumo de métodos existentes en `src/models/userModel.js`.
- **Helpers:** Uso de `src/utils/AppError.js`, `src/utils/response.js` y `src/utils/asyncHandler.js`.
- **Seguridad y Privacidad:** Protección de datos personales (email oculto para perfiles ajenos y resultados de búsqueda; no exposición de credenciales criptográficas).
- **Pruebas:** Incorporación de suite de pruebas en `tests/userController.test.js` y actualización del script `test` en `package.json`.
