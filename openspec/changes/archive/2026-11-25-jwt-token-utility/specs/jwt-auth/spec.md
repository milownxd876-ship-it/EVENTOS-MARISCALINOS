# Spec: jwt-auth

## Purpose

Proveer un mecanismo utilitario para la generación, firma y verificación estricta de JSON Web Tokens (JWT) que permita mantener sesiones autenticadas sin estado, propagar la identidad del usuario y controlar el ciclo de vida del token con manejo estandarizado de excepciones HTTP 401.

## Requirements

### Requirement: Generación de tokens JWT firmados
El sistema debe permitir la generación de tokens JWT firmados criptográficamente mediante `generateToken(payload)`, utilizando la clave secreta `JWT_SECRET` y el tiempo de expiración configurado (`process.env.JWT_EXPIRES_IN` o por defecto `24h`). El payload debe contener de forma obligatoria el identificador del usuario (`id` o `userId`) y su correo electrónico (`email`). Si faltan estos campos requeridos o el payload es inválido, la función debe lanzar un error descriptivo impidiendo la emisión del token.

#### Scenario: Emisión exitosa de token JWT tras autenticación
- **WHEN** se invoca `generateToken` con un payload que incluye `id` (o `userId`) y `email` válidos.
- **THEN** la función retorna una cadena JWT compacta válida firmada con `JWT_SECRET` y configurada con el tiempo de expiración determinado.

#### Scenario: Rechazo por payload incompleto o inválido
- **WHEN** se invoca `generateToken` con un payload nulo, sin identificador de usuario (`id`/`userId`) o sin `email`.
- **THEN** la función lanza un error impidiendo la generación del token JWT.

### Requirement: Verificación y decodificación de tokens válidos
El sistema debe verificar y decodificar tokens JWT a través de la función `verifyToken(token)`. Si la firma es correcta y el token no ha expirado, debe retornar el objeto con los datos de usuario contenidos en el payload decodificado.

#### Scenario: Verificación exitosa de un token vigente
- **WHEN** se invoca `verifyToken` con un token JWT válido y no expirado emitido con la clave secreta del sistema.
- **THEN** la función retorna el objeto decodificado que contiene el identificador y correo electrónico del usuario.

### Requirement: Manejo de tokens inválidos o expirados con AppError (HTTP 401)
El sistema debe interceptar cualquier error de verificación de tokens, distinguiendo tokens expirados (`TokenExpiredError`) y tokens con firma o estructura alterada (`JsonWebTokenError`), lanzando en ambos casos una instancia de `AppError` con código de estado HTTP 401 (Unauthorized) y un mensaje claro de seguridad.

#### Scenario: Token expirado
- **WHEN** se invoca `verifyToken` con un token cuya fecha de vigencia (`exp`) ha sido superada.
- **THEN** la función lanza una instancia de `AppError` con `statusCode` igual a 401 y un mensaje indicando que el token ha expirado.

#### Scenario: Token adulterado o firma inválida
- **WHEN** se invoca `verifyToken` con un token con firma no coincidente, cadena vacía o estructura malformada.
- **THEN** la función lanza una instancia de `AppError` con `statusCode` igual a 401 y un mensaje indicando que el token es inválido.
