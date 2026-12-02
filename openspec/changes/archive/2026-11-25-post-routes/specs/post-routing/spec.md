# Spec Delta

## Purpose

Proveer la capa de enrutamiento modular y protegida para la creación de estados, consulta del feed de publicaciones y eliminación controlada bajo el prefijo `/api/v1/posts`.

## ADDED Requirements

### Requirement: Protección de acceso restringido en rutas de publicaciones (RN-02)
El sistema MUST aplicar el middleware `authenticateToken` de manera global en el enrutador de publicaciones, rechazando con código HTTP 401 Unauthorized cualquier solicitud sin un token de sesión válido.

#### Scenario: Rechazo de peticiones sin autenticación
- **WHEN** un cliente realiza una petición `GET /api/v1/posts`, `POST /api/v1/posts` o `DELETE /api/v1/posts/:id` sin cabecera `Authorization`.
- **THEN** el sistema rechaza la solicitud con código HTTP 401 Unauthorized sin ejecutar el controlador.

#### Scenario: Acceso permitido con token válido
- **WHEN** un cliente realiza una petición con una cabecera `Authorization: Bearer <token_valido>`.
- **THEN** el sistema valida el token e invoca el controlador de publicaciones inyectando `req.user`.

### Requirement: Enrutamiento REST para creación, consulta y eliminación de publicaciones
El sistema MUST mapear las peticiones `POST /` hacia `createNewPost`, las peticiones `GET /` hacia `getFeed` y las peticiones `DELETE /:id` hacia `removePost`.

#### Scenario: Despacho de creación de publicación (POST /)
- **WHEN** un usuario autenticado envía una petición `POST /api/v1/posts` con el contenido de la publicación.
- **THEN** el enrutador delega la solicitud al controlador `createNewPost`.

#### Scenario: Despacho de consulta de feed (GET /)
- **WHEN** un usuario autenticado envía una petición `GET /api/v1/posts`.
- **THEN** el enrutador delega la solicitud al controlador `getFeed`.

#### Scenario: Despacho de eliminación de publicación (DELETE /:id)
- **WHEN** un usuario autenticado envía una petición `DELETE /api/v1/posts/10`.
- **THEN** el enrutador delega la solicitud al controlador `removePost` con `req.params.id` fijado en `10`.
