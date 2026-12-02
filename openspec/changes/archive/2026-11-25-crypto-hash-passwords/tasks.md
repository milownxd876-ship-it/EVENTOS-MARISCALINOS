# Tasks

## 1. Configuración y Constantes de Criptografía

- [x] 1.1 Crear la estructura de directorios `src/utils/` y el archivo `src/utils/hash.js` configurando la importación de `bcryptjs`.
- [x] 1.2 Definir y exportar la constante global `SALT_ROUNDS = 10` en `src/utils/hash.js` asegurando el cumplimiento explícito de RNF-01.

## 2. Implementación de Funciones Criptográficas

- [x] 2.1 Implementar la función asíncrona `hashPassword(plainPassword)` en `src/utils/hash.js`, validando que la contraseña sea una cadena de texto no vacía y generando el hash con `bcrypt.hash(plainPassword, SALT_ROUNDS)` sin bloquear el Event Loop.
- [x] 2.2 Implementar la función asíncrona `comparePassword(plainPassword, hashedPassword)` en `src/utils/hash.js`, validando la presencia de ambos parámetros (retornando `false` si alguno falta) y realizando la comparación segura con `bcrypt.compare`.
- [x] 2.3 Configurar las exportaciones en `src/utils/hash.js` bajo el estándar ES Modules tanto de forma nominal (`hashPassword`, `comparePassword`, `SALT_ROUNDS`) como por defecto.

## 3. Pruebas Unitarias y Verificación de Seguridad

- [x] 3.1 Crear la suite de pruebas unitarias en `tests/hash.test.js` cubriendo la generación de hashes compatibles con bcrypt, la unicidad de sal y el rechazo de contraseñas vacías o de tipos inválidos.
- [x] 3.2 Agregar en `tests/hash.test.js` las pruebas de comparación para credenciales correctas, erróneas y manejo de parámetros ausentes o nulos, simulando los flujos de registro (RF-01) y login (RF-02).
- [x] 3.3 Ejecutar la suite con `node --test tests/hash.test.js` y verificar que todas las pruebas pasen satisfactoriamente.
