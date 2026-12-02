# Design

## Context

El sistema requiere autenticación de usuarios basada en contraseñas cifradas. Hasta el momento, no existía un módulo utilitario centralizado en `src/utils/hash.js` que estandarizara el factor de costo de salting y las validaciones de entrada, conforme al RNF-01 y las especificaciones del SAD. Véase `proposal.md` para la motivación y `specs/password-security/spec.md` para los contratos funcionales.

## Goals / Non-Goals

**Goals:**
- Proporcionar funciones utilitarias asíncronas puras (`hashPassword` y `comparePassword`) en `src/utils/hash.js`.
- Configurar de forma inmutable la constante `SALT_ROUNDS = 10` en cumplimiento explícito del RNF-01 (factor de costo $\ge 10$).
- Garantizar que las operaciones criptográficas se ejecuten en el pool de hilos de libuv sin bloquear el Event Loop principal de Node.js.
- Ofrecer protección contra ataques de temporización (timing attacks) delegando la comparación segura a bcrypt.
- Validar exhaustivamente las entradas antes de procesarlas (rechazo de vacíos, espacios en blanco o tipos incompatibles).

**Non-Goals:**
- No incluye persistencia en base de datos ni interacción directa con SQLite o PostgreSQL (responsabilidad de la capa de acceso a datos).
- No gestiona tokens JWT ni cabeceras de autorización HTTP (responsabilidad de `server/auth.js` o middleware de sesión).
- No aplica políticas de complejidad de contraseñas (longitud mínima, caracteres especiales); esto corresponde a la capa de validación de esquemas/DTOs.

## Decisions

1. **Uso de `bcryptjs` como librería de cabecera**
   - *Decisión:* Emplear `bcryptjs`, ya instalada en las dependencias del proyecto.
   - *Alternativa descartada:* Utilizar el paquete nativo `bcrypt` de C++ o funciones SHA-256 nativas de `node:crypto`.
   - *Razón:* `bcryptjs` es 100% JavaScript portable, no requiere compiladores C++ locales en entornos Windows/Linux, y bcrypt incluye salting automático y resistencia demostrada contra GPUs a diferencia de algoritmos de hash rápido como SHA-256.

2. **Factor de costo fijado en `SALT_ROUNDS = 10`**
   - *Decisión:* Definir `export const SALT_ROUNDS = 10;`.
   - *Alternativa descartada:* Permitir que el factor de costo sea variable o configurable por parámetro en cada llamada.
   - *Razón:* Estandariza la seguridad en todo el sistema según el RNF-01, equilibrando un tiempo de cómputo seguro (~80-150 ms por hash) sin degradar la experiencia de usuario ni sobrecargar la CPU.

3. **Política de manejo de errores diferenciada entre hash y compare**
   - *Decisión:* `hashPassword` lanza excepciones descriptivas (`Error`) si la entrada es inválida o vacía; `comparePassword` retorna `false` de forma silenciosa y segura si falta algún parámetro o las credenciales no coinciden.
   - *Razón:* Durante el registro/hashing una entrada vacía indica un fallo de desarrollo o petición malformada que debe detenerse de inmediato. Durante la autenticación, un error en los parámetros debe tratarse como fallo de autenticación (`false`) para evitar fugar información sobre la causa del rechazo y prevenir caídas del servidor.

4. **Estándar de módulos ES Modules**
   - *Decisión:* Exportar como `export async function hashPassword...` y `export const SALT_ROUNDS...`, con exportación por defecto de conveniencia.
   - *Razón:* Se alinea con `"type": "module"` en `package.json` y el estándar moderno de Node.js.

## Risks / Trade-offs

- **[Carga de CPU ante ráfagas de registros o inicios de sesión concurrentes]** → Las funciones son asíncronas (`async/await`) utilizando internamente el threadpool asíncrono, impidiendo que el hilo principal se congele ante múltiples peticiones.
- **[Ataques de temporización durante el login]** → `bcrypt.compare` realiza la verificación en tiempo constante, evitando que diferencias en el tiempo de comparación revelen información sobre la validez de la contraseña.
- **[Hashes corruptos o de formato inválido en base de datos]** → `comparePassword` encapsula la llamada en `try/catch` para devolver `false` en lugar de propagar errores no controlados.

## Migration Plan

1. Crear el módulo en `src/utils/hash.js`.
2. Crear la suite de pruebas unitarias en `tests/hash.test.js` para certificar todas las ramas de ejecución y validaciones.
3. Integrar en las rutas de registro y autenticación reemplazando invocaciones dispersas.
