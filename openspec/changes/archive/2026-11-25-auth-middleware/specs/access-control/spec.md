# Spec: access-control

## Purpose

Proveer control de acceso y verificación de identidad para rutas protegidas mediante la validación de cabeceras Bearer JWT y la inyección del contexto de usuario.

## ADDED Requirements

### Requirement: Validación de cabecera Authorization y esquema Bearer (RN-02)
El middleware authenticateToken MUST inspeccionar la cabecera `Authorization` de las peticiones entrantes. DEBE (MUST) verificar que exista y comience con el prefijo `Bearer <token>`. Si no se proporciona o el formato no es válido, DEBE (MUST) responder con código HTTP 401 Unauthorized y un mensaje claro de acceso restringido.

#### Scenario: Petición con cabecera Authorization ausente
- **WHEN** se realiza una petición a una ruta protegida sin la cabecera `Authorization`.
- **THEN** el middleware interrumpe la petición retornando código HTTP 401.

#### Scenario: Petición con esquema de autorización no Bearer o malformado
- **WHEN** se envía una cabecera `Authorization` sin el prefijo "Bearer " o con una cadena de token vacía.
- **THEN** el middleware interrumpe la petición retornando código HTTP 401.

### Requirement: Verificación de vigencia del token y existencia de usuario activo
El middleware MUST validar la firma y expiración del token mediante `verifyToken`. DEBE (MUST) verificar en la base de datos SQLite que el usuario identificado por `userId` exista. Si el token está expirado, alterado o el usuario ya no existe en la base de datos, DEBE (MUST) responder con código HTTP 401.

#### Scenario: Token expirado o con firma alterada
- **WHEN** se envía un token con fecha de expiración superada o con firma manipulada.
- **THEN** el middleware retorna código HTTP 401 impidiendo el acceso.

#### Scenario: Usuario inexistente en la base de datos
- **WHEN** se envía un token válido pero el usuario referenciado no existe en la base de datos.
- **THEN** el middleware retorna código HTTP 401 denegando el acceso.

### Requirement: Inyección de identidad en req.user y continuación de ejecución
Tras una validación exitosa del token y del usuario en la base de datos, el middleware MUST adjuntar los datos seguros del usuario en `req.user` (`id`, `email`, `fullName`) y DEBE (MUST) invocar `next()` permitiendo el paso al controlador o middleware posterior.

#### Scenario: Autenticación exitosa y propagación de contexto
- **WHEN** se envía un token Bearer válido perteneciente a un usuario existente.
- **THEN** el middleware inyecta los datos del usuario en `req.user` y cede el control a `next()`.
