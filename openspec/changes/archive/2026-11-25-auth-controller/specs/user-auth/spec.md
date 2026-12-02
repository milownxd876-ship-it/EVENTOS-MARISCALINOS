# Spec: user-auth

## Purpose

Proveer endpoints y controladores desacoplados para la gestión segura de identidades de usuario, cubriendo el registro de nuevas cuentas con validación estricta y el inicio de sesión con emisión de credenciales temporales basadas en JWT.

## ADDED Requirements

### Requirement: Registro de usuarios con validación y unicidad (RF-01, RN-01, RNF-01)
El sistema MUST procesar solicitudes de registro validando presencia de datos, formato de correo y contraseña de al menos 8 caracteres. DEBE (MUST) rechazar correos duplicados con HTTP 409 (RN-01), hashear la credencial con bcrypt (RNF-01), persistir el usuario y responder con HTTP 201 Created excluyendo el hash de la contraseña.

#### Scenario: Registro exitoso de un nuevo usuario
- **WHEN** se envía una solicitud de registro con `fullName`, un `email` no registrado previamente y una `password` de al menos 8 caracteres.
- **THEN** el sistema registra el usuario con su contraseña hasheada y retorna código HTTP 201 con los datos públicos del usuario (`id`, `fullName`, `email`, `created_at`) sin exponer el hash de la contraseña.

#### Scenario: Rechazo por datos de registro incompletos o contraseña corta
- **WHEN** se envía una solicitud de registro donde falta alguno de los campos requeridos (`fullName`, `email`, `password`) o la contraseña tiene menos de 8 caracteres.
- **THEN** el sistema rechaza la solicitud con código HTTP 400 y un mensaje descriptivo del error de validación.

#### Scenario: Rechazo por correo electrónico duplicado (RN-01)
- **WHEN** se intenta registrar una cuenta utilizando un correo electrónico que ya existe en la base de datos.
- **THEN** el sistema rechaza la solicitud con código HTTP 409 (Conflict) indicando que el correo ya se encuentra registrado.

### Requirement: Inicio de sesión y emisión de credencial JWT (RF-02)
El sistema MUST procesar solicitudes de inicio de sesión requiriendo `email` y `password`. DEBE (MUST) validar credenciales de forma opaca respondiendo con HTTP 401 si el usuario no existe o la contraseña no coincide. Si las credenciales son válidas, DEBE (MUST) emitir un token JWT firmado y responder con HTTP 200 OK incluyendo el token y los datos públicos del usuario.

#### Scenario: Inicio de sesión exitoso con emisión de JWT
- **WHEN** se envía una solicitud de login con correo y contraseña válidos y coincidentes con un usuario existente.
- **THEN** el sistema responde con código HTTP 200 OK, un token JWT firmado válido y el objeto con los datos públicos del usuario autenticado.

#### Scenario: Rechazo por campos de credenciales faltantes
- **WHEN** se envía una solicitud de inicio de sesión sin `email` o sin `password`.
- **THEN** el sistema responde con código HTTP 400 informando que las credenciales están incompletas.

#### Scenario: Rechazo con código 401 ante credenciales inválidas
- **WHEN** se envía una solicitud con un correo inexistente o una contraseña incorrecta.
- **THEN** el sistema responde con código HTTP 401 y el mensaje de error genérico "Credenciales inválidas" previniendo la enumeración de usuarios.
