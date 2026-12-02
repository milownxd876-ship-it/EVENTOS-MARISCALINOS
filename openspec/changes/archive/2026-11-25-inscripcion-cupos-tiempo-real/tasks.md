# Tasks

## 1. Backend de inscripciones y cupos

- [x] 1.1 Agregar en `server/routes/eventos.js` una función reutilizable que calcule cupos ocupados y disponibles con `cupo_maximo - COUNT(inscripciones confirmadas)` y verificar que `GET /api/eventos` y `GET /api/eventos/:id` devuelvan ambos valores correctos.
- [x] 1.2 Implementar `POST /api/eventos/:id/inscripciones` dentro de `withTransaction` con `SELECT ... FOR UPDATE` sobre la fila del evento, validando evento activo, fecha límite y cupo disponible; verificar que con cupo libre se cree la inscripción `confirmada` y el conteo baje en uno.
- [x] 1.3 Traducir el error del índice único parcial (`23505`) a una respuesta de "ya estás inscrito" y verificar que un segundo intento del mismo estudiante al mismo evento no cree otra inscripción confirmada.
- [x] 1.4 Rechazar inscripciones cuando la fecha límite ya venció o el cupo está lleno, devolviendo los mensajes "Inscripción cerrada" y "Sin cupos" respectivamente; verificar ambos casos con peticiones HTTP.
- [x] 1.5 Implementar `DELETE /api/inscripciones/:id` que valide pertenencia al usuario autenticado y fecha límite, marque `estado = 'cancelada'` y `fecha_cancelacion`; verificar que el cupo disponible aumente de inmediato.
- [x] 1.6 Implementar `GET /api/mis-inscripciones` que liste las inscripciones del usuario autenticado con evento, fecha y estado; verificar que solo devuelva las del usuario del token.
- [x] 1.7 Agregar pruebas automatizadas del flujo de inscripción y cancelación en `tests/` (incluyendo la carrera por el último cupo) y verificar con `npm test` que todas pasan.

## 2. Interfaz de inscripción y cupos

- [x] 2.1 Mostrar en cada tarjeta y en la ficha del evento los cupos "ocupados/máximo", las vacantes disponibles y una barra de ocupación con porcentaje; verificar visualmente con un evento de cupo 1 y otro de cupo 10.
- [x] 2.2 Agregar el botón "Inscribirme" para usuarios autenticados con rol estudiante y actualizar el conteo tras inscribirse; verificar que el botón desaparece o cambia de estado tras la confirmación.
- [x] 2.3 Deshabilitar el botón y mostrar "Sin cupos" cuando la ocupación llegue al 100%, y "Inscripción cerrada" cuando venza la fecha límite; verificar ambos estados en pantalla.
- [x] 2.4 Mostrar el botón "Cancelar inscripción" en eventos donde el estudiante ya está inscrito y confirmar que el cupo vuelve a aparecer disponible tras cancelar.
- [x] 2.5 Mostrar los mensajes de error del backend (duplicado, sin cupos, inscripción cerrada, cancelación fuera de plazo) en la ficha del evento; verificar cada mensaje provocando el caso correspondiente.

## 3. Verificación integral

- [x] 3.1 Ejecutar la prueba de concurrencia de dos estudiantes al último cupo contra la API real y verificar que solo una inscripción quede `confirmada`.
- [x] 3.2 Recorrer el flujo manual completo (iniciar sesión → inscribirse → ver barra de cupos → cancelar → ver cupo liberado) y verificar que el conteo coincide con la base de datos.
- [x] 3.3 Revisar la vista en móvil y escritorio del catálogo y la ficha con cupos y botones, verificando que no existan desbordes visuales.
