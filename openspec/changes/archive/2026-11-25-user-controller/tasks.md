# Tasks

## 1. Implementación del Controlador de Usuarios (src/controllers/userController.js)

- [x] 1.1 Implementar en `src/controllers/userController.js` las funciones `getMyProfile` y `updateMyProfile` envueltas en `asyncHandler`, validando el identificador autenticado (`req.user.id`), aplicando control de propiedad (`RN-03`), validando que `fullName` sea una cadena de al menos 3 caracteres, y retornando respuestas estandarizadas con `sendSuccess`.
- [x] 1.2 Implementar en `src/controllers/userController.js` las funciones `getUserProfileById` y `searchUsers` envueltas en `asyncHandler`, asegurando la sanitización estricta de privacidad (omisión de `email` y `password_hash` en perfiles ajenos y en búsquedas) y retorno de arreglo vacío ante consultas vacías.
- [x] 1.3 Implementar en `src/controllers/userController.js` la función `connectFriend` envuelta en `asyncHandler`, validando la existencia del usuario destino con `findUserById`, impidiendo auto-vinculación (`friendId !== req.user.id`), persistiendo el vínculo con `addFriend` y respondiendo con código HTTP 201 Created.

## 2. Pruebas Automatizadas y Verificación de Integración

- [x] 2.1 Crear la suite de pruebas unitarias y de integración en `tests/userController.test.js` con `node:test` y `node:assert`, validando casos exitosos, rechazos operacionales (400, 401, 404), sanitización de datos privados y vínculos de amistad.
- [x] 2.2 Actualizar el script `test` en `package.json` para incluir `tests/userController.test.js` y ejecutar `npm test` verificando que el 100% de la suite completa pase satisfactoriamente.
