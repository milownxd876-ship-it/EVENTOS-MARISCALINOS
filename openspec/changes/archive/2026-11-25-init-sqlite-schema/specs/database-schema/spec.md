# Spec Delta

## Purpose

Define y garantiza la estructura relacional, restricciones de integridad referencial, unicidad y reglas de visibilidad en SQLite3 para usuarios, publicaciones y relaciones de amistad.

## ADDED Requirements

### Requirement: Inicialización idempotente del esquema de datos
El sistema DEBE (MUST) crear las tablas principales (`users`, `posts`, `friends`) de forma segura e idempotente mediante sentencias `CREATE TABLE IF NOT EXISTS` y habilitar el soporte de claves foráneas en SQLite3.

#### Scenario: Primera inicialización de la base de datos
- **WHEN** se ejecuta la inicialización sobre una base de datos SQLite3 vacía o recién creada
- **THEN** el sistema crea exitosamente las tablas `users`, `posts` y `friends` y activa `PRAGMA foreign_keys = ON`

#### Scenario: Reejecución segura sin alteración de datos existentes
- **WHEN** se invoca nuevamente la inicialización con tablas y registros ya existentes
- **THEN** la ejecución finaliza de manera exitosa sin errores y preserva la integridad de los datos existentes

---

### Requirement: Estructura e integridad de la tabla users
El sistema DEBE (MUST) almacenar los datos de usuario en la tabla `users`, asegurando un identificador autoincremental, nombre completo obligatorio, correo electrónico único y hash de contraseña no nulo.

#### Scenario: Registro con correo electrónico ya existente
- **WHEN** se intenta insertar un registro en `users` con un correo que ya existe en la tabla
- **THEN** SQLite3 rechaza la inserción por violación de la restricción `UNIQUE` en la columna `email`

#### Scenario: Inserción válida de usuario
- **WHEN** se inserta un usuario con `full_name`, `email` único y `password_hash`
- **THEN** el registro se almacena con su `id` autoincremental y `created_at` asignado con la fecha y hora actual

---

### Requirement: Estructura y control de privacidad en la tabla posts
El sistema DEBE (MUST) asociar cada publicación a un usuario mediante `user_id` con eliminación en cascada (`ON DELETE CASCADE`) y restringir la visibilidad estrictamente a `PUBLIC`, `FRIENDS` o `PRIVATE`.

#### Scenario: Creación de publicación con visibilidad permitida
- **WHEN** se inserta una publicación con `visibility` con valor `'PUBLIC'`, `'FRIENDS'` o `'PRIVATE'`
- **THEN** SQLite3 acepta el registro y lo vincula al usuario correspondiente

#### Scenario: Rechazo de publicación con visibilidad inválida
- **WHEN** se intenta insertar una publicación con un valor de visibilidad no reconocido (por ejemplo `'ONLY_ME'`)
- **THEN** SQLite3 rechaza la inserción por violación de la restricción `CHECK(visibility IN ('PUBLIC', 'FRIENDS', 'PRIVATE'))`

#### Scenario: Eliminación en cascada de publicaciones
- **WHEN** se elimina un registro de la tabla `users`
- **THEN** todas las publicaciones asociadas a ese `user_id` se eliminan automáticamente de la tabla `posts`

---

### Requirement: Relaciones de amistad y unicidad en la tabla friends
El sistema DEBE (MUST) gestionar los vínculos de amistad entre usuarios mediante `user_id` y `friend_id` con eliminación en cascada, estado restringido a `PENDING` o `ACCEPTED`, y restricción de unicidad compuesta `UNIQUE(user_id, friend_id)`.

#### Scenario: Creación de relación de amistad única
- **WHEN** se registra un vínculo entre un usuario emisor y receptor que aún no están asociados
- **THEN** el registro se inserta con estado por defecto `'ACCEPTED'` y sus claves foráneas válidas

#### Scenario: Prevención de relaciones duplicadas
- **WHEN** se intenta insertar un registro en `friends` con un par `(user_id, friend_id)` ya existente
- **THEN** SQLite3 rechaza la inserción por violación de la restricción `UNIQUE(user_id, friend_id)`

#### Scenario: Eliminación en cascada de vínculos de amistad
- **WHEN** se elimina un usuario registrado en la tabla `users`
- **THEN** se eliminan automáticamente todos los registros de `friends` donde figure como `user_id` o `friend_id`
