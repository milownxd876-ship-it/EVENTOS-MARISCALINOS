# Tasks

## 1. Ampliación del Modelo de Datos (userModel.js)

- [x] 1.1 Implementar en `src/models/userModel.js` las funciones `updateUserProfile(userId, { fullName })` y `searchUsersByName(query, excludeUserId)` con sentencias preparadas de SQLite3, asegurando la no exposición de `password_hash` y la exclusión del propio usuario en búsquedas.
- [x] 1.2 Implementar en `src/models/userModel.js` las funciones `addFriend(userId, friendId)` y `areFriends(userId, targetUserId)` para la tabla `friends`, garantizando inserciones idempotentes (`INSERT OR IGNORE`) y retorno booleano estricto, exportando la totalidad de las funciones del modelo.

## 2. Pruebas Unitarias Automatizadas y Verificación

- [x] 2.1 Crear la suite de pruebas unitarias `tests/userModel.test.js` con `node:test` y `node:assert`, validando la actualización de nombre de perfil, la búsqueda con límite y filtros, la creación de vínculos de amistad mutuos y la evaluación booleana de `areFriends`.
- [x] 2.2 Actualizar el script `test` en `package.json` para incluir `tests/userModel.test.js` y ejecutar `npm test` verificando la ejecución exitosa de la suite completa al 100%.
