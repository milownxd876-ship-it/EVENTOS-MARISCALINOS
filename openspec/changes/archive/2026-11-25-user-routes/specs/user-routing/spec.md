# Spec Delta

## Purpose

Exponer de forma protegida, ordenada y modular los endpoints RESTful para la gestión del perfil de usuario, búsqueda en el directorio escolar y vinculación de contactos de amistad.

## ADDED Requirements

### Requirement: Protección de acceso restringido en rutas de usuario (RN-02)
El sistema MUST aplicar el middleware `authenticateToken` de manera global en el enrutador de usuarios, interceptando todas las peticiones y rechazando con código HTTP 401 aquellas que no suministren un token de autorización válido.

#### Scenario: Rechazo de petición a rutas de usuario sin autenticación
- **WHEN** un cliente envía una petición HTTP a cualquier ruta bajo `/api/v1/users` sin la cabecera `Authorization`.
- **THEN** el sistema rechaza la petición con código HTTP 401 Unauthorized sin invocar al controlador correspondiente.

#### Scenario: Acceso concedido con token Bearer válido
- **WHEN** un cliente envía una petición HTTP con una cabecera `Authorization: Bearer <token_valido>`.
- **THEN** el sistema permite el paso e invoca el controlador de usuario correspondiente inyectando `req.user`.

### Requirement: Despacho ordenado y prevención de colisiones en rutas
El sistema MUST definir las rutas estáticas (`/me` y `/search`) con precedencia sobre las rutas con parámetros dinámicos (`/:id`) para asegurar que las solicitudes dirigidas a `/me` y `/search` no sean capturadas erróneamente como identificadores.

#### Scenario: Despacho correcto a la ruta de perfil propio
- **WHEN** un usuario autenticado realiza una petición `GET /api/v1/users/me`.
- **THEN** el sistema enruta la solicitud al controlador `getMyProfile` sin interpretar `me` como un identificador de usuario.

#### Scenario: Despacho correcto a la ruta de búsqueda
- **WHEN** un usuario autenticado realiza una petición `GET /api/v1/users/search?q=mariscal`.
- **THEN** el sistema enruta la solicitud al controlador `searchUsers` sin interpretar `search` como un identificador de usuario.

#### Scenario: Despacho correcto a la ruta por identificador
- **WHEN** un usuario autenticado realiza una petición `GET /api/v1/users/42`.
- **THEN** el sistema enruta la solicitud al controlador `getUserProfileById` con el parámetro `req.params.id` fijado en `42`.

### Requirement: Mapeo de actualización de perfil y vinculación de amistades
El sistema MUST mapear las operaciones de modificación de perfil propio a través de `PUT /me` (y `PATCH /me`) hacia `updateMyProfile`, y el registro de amistades a través de `POST /:id/friends` (y `POST /friends/:id`) hacia `connectFriend`.

#### Scenario: Despacho de actualización de perfil propio
- **WHEN** un usuario autenticado envía una petición `PUT /api/v1/users/me` con datos de perfil.
- **THEN** el sistema invoca el controlador `updateMyProfile` para procesar la actualización.

#### Scenario: Despacho de vinculación de amistad
- **WHEN** un usuario autenticado envía una petición `POST /api/v1/users/42/friends`.
- **THEN** el sistema invoca el controlador `connectFriend` con el identificador del amigo en `req.params.id`.
