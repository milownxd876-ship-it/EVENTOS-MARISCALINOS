# Spec Delta

## Purpose

Proveer operaciones de base de datos preparadas para la persistencia, filtrado estricto de visibilidad multinivel (PUBLIC, FRIENDS, PRIVATE) y eliminación de publicaciones en la red social escolar.

## ADDED Requirements

### Requirement: Creación segura de publicaciones
El sistema MUST permitir persistir una nueva publicación vinculada a un usuario con su contenido y nivel de visibilidad (`PUBLIC`, `FRIENDS`, `PRIVATE`), retornando el registro insertado junto con el nombre completo del autor (`author_name`).

#### Scenario: Creación exitosa de una publicación pública
- **WHEN** un usuario registrado envía el contenido de su publicación con visibilidad `PUBLIC`.
- **THEN** el sistema inserta el registro en la base de datos y retorna los datos completos de la publicación incluyendo `author_name`.

#### Scenario: Creación exitosa con visibilidad de amigos o privada
- **WHEN** un usuario registra una publicación con visibilidad `FRIENDS` o `PRIVATE`.
- **THEN** el sistema persiste la publicación respetando la restricción de visibilidad configurada.

### Requirement: Consulta de feed con filtrado estricto de privacidad (RF-04)
El sistema MUST filtrar el feed de publicaciones a nivel de consulta SQL, exponiendo publicaciones `PUBLIC` a cualquier solicitante, publicaciones del propio autor (incluyendo sus `PRIVATE`), y publicaciones `FRIENDS` únicamente a usuarios con vínculo de amistad activo (`ACCEPTED`), ordenadas de forma cronológica descendente.

#### Scenario: Visualización de publicaciones públicas por cualquier usuario
- **WHEN** un usuario solicita el feed de publicaciones.
- **THEN** el sistema incluye todas las publicaciones registradas con visibilidad `PUBLIC` de cualquier autor.

#### Scenario: Visualización exclusiva de publicaciones privadas por el autor
- **WHEN** el autor de una publicación `PRIVATE` consulta su feed.
- **THEN** el sistema incluye su publicación privada en el listado, pero la excluye para cualquier otro usuario.

#### Scenario: Filtrado de publicaciones FRIENDS entre amigos versus no amigos
- **WHEN** un usuario consulta el feed de publicaciones.
- **THEN** el sistema incluye publicaciones `FRIENDS` de sus contactos aceptados, pero excluye las publicaciones `FRIENDS` de autores sin vínculo de amistad mutua.

### Requirement: Consulta individual y eliminación de publicaciones
El sistema MUST proveer la consulta de publicaciones por identificador (`findPostById`) para verificación de existencia y control de propiedad (`RN-03`), y la eliminación atómica (`deletePostById`) retornando un booleano confirmatorio.

#### Scenario: Consulta de publicación existente por identificador
- **WHEN** se consulta una publicación por su identificador único existente.
- **THEN** el sistema retorna los datos de la publicación solicitada.

#### Scenario: Eliminación exitosa de publicación
- **WHEN** se solicita la eliminación de una publicación existente por su identificador.
- **THEN** el sistema elimina el registro de la tabla `posts` y retorna `true`.

#### Scenario: Intento de eliminación de publicación inexistente
- **WHEN** se solicita eliminar una publicación con un identificador que no existe.
- **THEN** el sistema no afecta registros y retorna `false`.
