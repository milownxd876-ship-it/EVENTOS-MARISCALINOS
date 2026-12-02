# Spec Delta

## Purpose

Proveer la capa de controladores HTTP para la publicación de estados escolares, obtención de feed según niveles de visibilidad social y eliminación restringida por propiedad.

## ADDED Requirements

### Requirement: Creación controlada de publicaciones (RF-03, RF-04)
El sistema MUST permitir a un usuario autenticado registrar una publicación validando que el contenido tenga entre 1 y 1000 caracteres y que la visibilidad sea `PUBLIC`, `FRIENDS` o `PRIVATE`, respondiendo con código HTTP 201 Created.

#### Scenario: Creación exitosa con visibilidad explícita
- **WHEN** un usuario autenticado envía un contenido válido y una visibilidad permitida (`FRIENDS`).
- **THEN** el sistema persiste la publicación y responde con código HTTP 201 Created y los datos del recurso.

#### Scenario: Creación exitosa con visibilidad por defecto
- **WHEN** un usuario autenticado envía una publicación sin especificar el campo `visibility`.
- **THEN** el sistema asigna automáticamente la visibilidad `PUBLIC` y responde con código HTTP 201 Created.

#### Scenario: Rechazo por contenido vacío o inválido
- **WHEN** el usuario envía una solicitud con contenido ausente, vacío o mayor a 1000 caracteres.
- **THEN** el sistema rechaza la petición con código HTTP 400 Bad Request.

#### Scenario: Rechazo por nivel de visibilidad no permitido
- **WHEN** el usuario envía un nivel de visibilidad no incluido en `PUBLIC`, `FRIENDS` o `PRIVATE`.
- **THEN** el sistema rechaza la petición con código HTTP 400 Bad Request.

### Requirement: Obtención del feed de publicaciones (RF-04)
El sistema MUST retornar el listado de publicaciones visibles para el usuario autenticado según los niveles de privacidad vigentes, respondiendo con código HTTP 200 OK bajo la estructura `{ status: "success", data: { posts: [...] } }`.

#### Scenario: Consulta exitosa del feed
- **WHEN** un usuario autenticado solicita el feed de publicaciones.
- **THEN** el sistema responde con código HTTP 200 OK y la lista de publicaciones visibles ordenadas cronológicamente.

### Requirement: Eliminación de publicaciones con control de propiedad (RN-03)
El sistema MUST permitir eliminar una publicación únicamente si el usuario autenticado es el propietario de la misma, respondiendo con 403 Forbidden si pertenece a un tercero y 404 Not Found si no existe.

#### Scenario: Eliminación exitosa de publicación propia
- **WHEN** el autor de una publicación envía una solicitud para eliminarla por su identificador.
- **THEN** el sistema elimina el registro de la base de datos y responde con código HTTP 200 OK.

#### Scenario: Rechazo de eliminación de publicación ajena (RN-03)
- **WHEN** un usuario autenticado intenta eliminar una publicación creada por otro usuario.
- **THEN** el sistema deniega la operación y responde con código HTTP 403 Forbidden.

#### Scenario: Rechazo por publicación inexistente
- **WHEN** se intenta eliminar una publicación con un identificador que no existe en el sistema.
- **THEN** el sistema responde con código HTTP 404 Not Found.

#### Scenario: Rechazo por identificador inválido
- **WHEN** se intenta eliminar una publicación enviando un identificador no numérico o menor a 1.
- **THEN** el sistema responde con código HTTP 400 Bad Request.
