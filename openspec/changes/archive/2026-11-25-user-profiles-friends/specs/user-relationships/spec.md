# Spec: user-relationships

## Purpose

Proveer operaciones de persistencia en base de datos para la actualización de perfiles de usuario, búsqueda en el directorio escolar y gestión de relaciones de amistad.

## ADDED Requirements

### Requirement: Actualización segura del perfil de usuario
El sistema MUST permitir actualizar el nombre completo (`full_name`) de un usuario mediante `updateUserProfile(userId, { fullName })` utilizando sentencias SQL preparadas. DEBE (MUST) verificar que el usuario exista y retornar el perfil actualizado (`id`, `fullName`, `email`, `created_at`) excluyendo estrictamente la columna `password_hash`.

#### Scenario: Actualización exitosa del nombre de usuario
- **WHEN** se solicita actualizar el nombre de un usuario existente con un valor válido.
- **THEN** el sistema actualiza el registro en la base de datos y retorna el perfil con el nuevo nombre sin exponer `password_hash`.

#### Scenario: Intento de actualización sobre usuario inexistente
- **WHEN** se intenta actualizar el perfil de un `userId` que no existe en la base de datos.
- **THEN** el sistema retorna `null` o lanza un error indicando que el registro no fue encontrado.

### Requirement: Búsqueda de usuarios en el directorio escolar
El sistema MUST permitir buscar usuarios registrados por coincidencia parcial de nombre mediante `searchUsersByName(query, excludeUserId)` utilizando `LIKE ?` y sentencias preparadas. DEBE (MUST) excluir de los resultados al usuario que realiza la consulta (`id != excludeUserId`), limitar el conjunto a 20 resultados y no exponer la columna `password_hash`.

#### Scenario: Búsqueda exitosa por coincidencia de nombre
- **WHEN** se realiza una búsqueda con un término presente en nombres de otros usuarios.
- **THEN** el sistema retorna una lista de hasta 20 usuarios coincidentes excluyendo al usuario consultante y sin `password_hash`.

### Requirement: Gestión y verificación de relaciones de amistad
El sistema MUST permitir registrar relaciones de amistad entre dos usuarios mediante `addFriend(userId, friendId)` de forma idempotente con estado `ACCEPTED`. DEBE (MUST) proveer la función `areFriends(userId, targetUserId)` que retorne un booleano indicando si existe un vínculo de amistad activo entre ambos usuarios.

#### Scenario: Creación de vínculo de amistad
- **WHEN** un usuario agrega a otro como amigo invocando `addFriend`.
- **THEN** el sistema inserta la relación en la tabla `friends` con estado `ACCEPTED` de manera idempotente.

#### Scenario: Verificación de amistad existente
- **WHEN** se consulta `areFriends` para dos usuarios que tienen un vínculo registrado con estado `ACCEPTED`.
- **THEN** la función retorna `true`.

#### Scenario: Verificación de amistad inexistente
- **WHEN** se consulta `areFriends` para dos usuarios sin vínculo de amistad registrado.
- **THEN** la función retorna `false`.
