# Spec Delta

## Purpose

Proveer la capa de controladores y endpoints para la consulta y actualización de perfiles de usuario, garantizando la privacidad de datos sensibles, la búsqueda en el directorio y la vinculación de amistades.

## ADDED Requirements

### Requirement: Consulta de perfil propio
El sistema MUST permitir al usuario autenticado obtener los datos completos de su propio perfil (`id`, `fullName`, `email`, `created_at`) utilizando el identificador seguro inyectado en la sesión.

#### Scenario: Consulta exitosa del perfil propio
- **WHEN** un usuario autenticado solicita su perfil personal.
- **THEN** el sistema responde con código HTTP 200 y los datos completos de su cuenta, incluyendo su correo electrónico y nombre.

#### Scenario: Intento de consulta sin usuario válido
- **WHEN** se solicita el perfil propio pero la cuenta asociada al token ya no existe en la base de datos.
- **THEN** el sistema responde con código HTTP 404 y un mensaje de error operacional.

### Requirement: Actualización de perfil propio con control de propiedad (RN-03)
El sistema MUST permitir a un usuario autenticado actualizar su nombre completo (`fullName`), exigiendo al menos 3 caracteres y restringiendo la modificación estrictamente a su propia cuenta.

#### Scenario: Actualización exitosa del nombre propio
- **WHEN** un usuario autenticado envía un nuevo nombre completo válido de al menos 3 caracteres.
- **THEN** el sistema actualiza el registro en la base de datos y responde con código HTTP 200 y el perfil actualizado.

#### Scenario: Rechazo por nombre inválido o demasiado corto
- **WHEN** el usuario intenta actualizar su perfil con un nombre vacío o de menos de 3 caracteres.
- **THEN** el sistema rechaza la operación con código HTTP 400 Bad Request.

### Requirement: Consulta de perfil público con privacidad de datos
El sistema MUST permitir consultar el perfil de un usuario por su identificador numérico, omitiendo el correo electrónico y datos sensibles si el perfil pertenece a un tercero.

#### Scenario: Consulta de perfil público de un tercero
- **WHEN** un usuario consulta el perfil de otro usuario registrado por su identificador.
- **THEN** el sistema responde con código HTTP 200 exponiendo únicamente datos públicos (`id`, `fullName`, `created_at`) y omitiendo estrictamente el correo electrónico.

#### Scenario: Consulta del propio perfil mediante identificador público
- **WHEN** un usuario autenticado consulta su propio identificador a través del endpoint por ID.
- **THEN** el sistema responde con código HTTP 200 e incluye su dirección de correo electrónico en la respuesta.

#### Scenario: Consulta de identificador inexistente
- **WHEN** se solicita el perfil de un usuario cuyo identificador no existe en la base de datos.
- **THEN** el sistema responde con código HTTP 404 Not Found.

### Requirement: Búsqueda sanitizada de usuarios en el directorio
El sistema MUST permitir la búsqueda de usuarios por coincidencia de nombre (`q`), retornando resultados sanitizados sin correos ni datos sensibles y excluyendo al propio solicitante.

#### Scenario: Búsqueda exitosa con término coincidente
- **WHEN** se realiza una búsqueda con un término presente en nombres de otros usuarios registrados.
- **THEN** el sistema retorna código HTTP 200 con la lista de usuarios coincidentes sin exponer sus correos electrónicos y excluyendo al solicitante.

#### Scenario: Búsqueda con término vacío
- **WHEN** se invoca la búsqueda sin proporcionar el parámetro `q` o con una cadena vacía.
- **THEN** el sistema responde con código HTTP 200 y una lista vacía de resultados.

### Requirement: Vinculación de contactos de amistad
El sistema MUST permitir registrar una relación de amistad hacia otro usuario registrado, impidiendo la auto-vinculación y validando la existencia de la cuenta destino.

#### Scenario: Registro exitoso de vínculo de amistad
- **WHEN** un usuario autenticado envía una solicitud para vincularse con otro usuario existente diferente de sí mismo.
- **THEN** el sistema registra el vínculo en la base de datos y responde con código HTTP 201 Created.

#### Scenario: Rechazo al intentar vincularse a sí mismo
- **WHEN** un usuario autenticado intenta registrar un vínculo de amistad enviando su propio identificador.
- **THEN** el sistema rechaza la solicitud con código HTTP 400 Bad Request.

#### Scenario: Rechazo al intentar vincular un usuario inexistente
- **WHEN** un usuario intenta vincularse con un identificador de usuario que no existe en el sistema.
- **THEN** el sistema responde con código HTTP 404 Not Found.
