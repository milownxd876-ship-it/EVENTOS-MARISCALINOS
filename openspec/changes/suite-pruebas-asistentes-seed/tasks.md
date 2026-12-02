# Tasks

## 1. Script de asistentes semilla

- [x] 1.1 Crear `scripts/seed-asistentes.js` con 8 usuarios de prueba (2 admins, 2 docentes, 3 estudiantes mariscalinos con tildes/eñes en nombres, 1 externo) usando `ON CONFLICT DO NOTHING`, y verificar con `node scripts/seed-asistentes.js` que imprime lista de usuarios creados
- [x] 1.2 Añadir el script `"seed:asistentes"` en `package.json` y verificar que `npm run seed:asistentes` se ejecuta sin errores y es idempotente (segunda ejecución no duplica registros)
- [x] 1.3 Crear `docs/asistentes-prueba.md` con tabla de credenciales

## 2. Script de eventos de demostración

- [x] 2.1 Crear `scripts/seed-eventos-demo.js` que genere 5 eventos en estados distintos: activo con cupos libres, activo agotado, inscripción cerrada por fecha, finalizado con inscritos, e inscribir a dos asistentes en el evento activo con constancias generadas, y verificar con `node scripts/seed-eventos-demo.js` que crea los registros correctamente
- [x] 2.2 Añadir el script `"seed:demo"` en `package.json` y verificar que `npm run seed:demo` es idempotente (usa títulos con año fijo para detectar duplicados)

## 3. Tests de integración con asistentes reales

- [x] 3.1 Crear `tests/integration/asistentes-login.test.js` probando login exitoso con cada credencial semilla (director, prof.garcia, prof.munoz, lucia.quispe, jose.mamani), respuestas 200 con token JWT válido y rol correcto, y verificar con `node --test tests/integration/asistentes-login.test.js`
- [x] 3.2 Crear `tests/integration/registro-datos-espanol.test.js` probando registro de cuenta nueva con nombres en español (tildes, eñes, grado con acento como `4.° A`) verificando que el token devuelto contiene el nombre correctamente codificado, y verificar con `node --test tests/integration/registro-datos-espanol.test.js`
- [x] 3.3 Crear `tests/integration/inscripcion-asistentes.test.js` probando que `lucia.quispe` y `jose.mamani` pueden inscribirse a un evento activo, reciben constancia con código `MC-` y sus nombres con tildes aparecen correctamente en la nómina de inscritos, y verificar con `node --test tests/integration/inscripcion-asistentes.test.js`

## 4. Test E2E del flujo docente

- [x] 4.1 Crear `tests/e2e/docente-flujo.test.js` simulando el journey completo del docente usando `prof.garcia@mariscal.edu.pe`: login → crear evento "Concurso de Matemáticas" → inscribir a `lucia.quispe` → verificar nómina con nombre correcto → exportar CSV con BOM UTF-8 y verificar que el nombre con tilde aparece sin corrupción, y verificar con `node --test tests/e2e/docente-flujo.test.js`

## 5. Integración en suite completa

- [x] 5.1 Actualizar el script `"test:integration"` en `package.json`
- [x] 5.2 Actualizar el script `"test:e2e"` en `package.json`
- [x] 5.3 Ejecutar la suite completa `npm test` y verificar que todos los tests pasan (0 fallos)

## Workflow follow-up

- Ejecutar `npm run seed:asistentes` y `npm run seed:demo` en el entorno de demostración antes de cada sesión de prueba manual.
- Archivar el cambio con `/opsx archive` una vez que todos los tests pasen.
