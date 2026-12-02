# Proposal

## Why

El sistema requiere garantizar la confidencialidad e integridad de las credenciales de acceso de los usuarios mediante mecanismos criptográficos seguros, evitando almacenar contraseñas en texto plano y mitigando ataques de fuerza bruta o temporización. Se necesita un módulo utilitario centralizado que implemente el algoritmo bcrypt con un factor de costo regulado según la directiva RNF-01 y la arquitectura de seguridad del sistema.

## What Changes

- Creación del módulo utilitario `src/utils/hash.js` utilizando la librería `bcryptjs`.
- Definición de la constante global de factor de costo `SALT_ROUNDS = 10` para cumplir explícitamente con RNF-01 (`saltRounds >= 10`).
- Implementación de la función asíncrona `hashPassword(plainPassword)` que valida entradas no vacías y genera el hash con sal aleatoria sin bloquear el Event Loop.
- Implementación de la función asíncrona `comparePassword(plainPassword, hashedPassword)` con manejo preventivo de parámetros ausentes y comparación en tiempo constante para mitigar ataques de temporización.
- Exportación del módulo bajo el estándar ES Modules (`export async function...`).
- Incorporación de pruebas unitarias y ejemplos de integración para los flujos de registro (RF-01) y login (RF-02).

## Capabilities

### New Capabilities
- `password-security`: Procesamiento criptográfico seguro de contraseñas mediante hashing con salting y verificación de credenciales para la autenticación de usuarios.

### Modified Capabilities
- *(Ninguna; introduce una capacidad utilitaria de seguridad para soporte transversal de autenticación).*

## Impact

- **Código:** Nuevo módulo en `src/utils/hash.js`.
- **Dependencias:** Utilización de `bcryptjs` ya presente en las dependencias del proyecto.
- **Seguridad:** Cumplimiento estricto de RNF-01 contra filtraciones de base de datos y ataques por tablas arcoíris.
- **Pruebas:** Cobertura de validaciones y flujos en `tests/hash.test.js`.
