# Spec Delta

## Purpose

Proveer servicios criptográficos seguros para el hashing con salting y la verificación de contraseñas de usuarios, garantizando el cumplimiento de RNF-01 y la protección contra ataques de temporización.

## ADDED Requirements

### Requirement: Hashing seguro de contraseñas con factor de costo RNF-01
El sistema DEBE (MUST) transformar las contraseñas en texto plano en un hash criptográfico mediante el algoritmo bcrypt utilizando un factor de costo de al menos 10 rondas (`SALT_ROUNDS = 10`), rechazando cadenas vacías o tipos de datos no válidos.

#### Scenario: Generación exitosa de hash de contraseña
- **WHEN** se proporciona una contraseña en texto plano no vacía
- **THEN** el sistema retorna de forma asíncrona un hash compatible con bcrypt que incorpora la sal y el factor de costo 10

#### Scenario: Rechazo de contraseña vacía o no válida
- **WHEN** se intenta hashear una cadena vacía, compuesta solo por espacios, nula o de tipo no string
- **THEN** el sistema interrumpe la operación y lanza un error descriptivo indicando que la contraseña debe ser una cadena no vacía

#### Scenario: Generación de sal única por cada hash
- **WHEN** se procesa la misma contraseña en texto plano en dos invocaciones sucesivas
- **THEN** el sistema genera dos hashes distintos debido a la inclusión de una sal aleatoria independiente en cada llamada

---

### Requirement: Verificación asíncrona de credenciales y mitigación de temporización
El sistema DEBE (MUST) validar contraseñas comparando el texto plano contra el hash almacenado mediante algoritmos de tiempo constante, retornando falso ante credenciales erróneas o ausencia de parámetros.

#### Scenario: Verificación exitosa de credenciales correctas
- **WHEN** se compara una contraseña en texto plano válida contra el hash previamente generado a partir de ella
- **THEN** el sistema retorna `true` confirmando la validez de la credencial

#### Scenario: Rechazo de credenciales incorrectas
- **WHEN** se compara una contraseña incorrecta contra el hash de un usuario
- **THEN** el sistema retorna `false` impidiendo el acceso

#### Scenario: Manejo seguro ante parámetros ausentes
- **WHEN** se invoca la verificación omitiendo la contraseña, el hash, o pasando valores nulos o indefinidos
- **THEN** el sistema retorna `false` sin emitir excepciones no controladas
