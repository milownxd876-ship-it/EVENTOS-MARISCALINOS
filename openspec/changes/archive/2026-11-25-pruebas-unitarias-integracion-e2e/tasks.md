# Tasks

## 1. Pruebas Unitarias (`tests/unit/`)

- [x] 1.1 Implementar `tests/unit/cupos.test.js` para verificar de forma aislada la función `fechaLimiteVencida` y las reglas lógicas de aforo y cupos disponibles, y verificar con `node --test tests/unit/cupos.test.js`
- [x] 1.2 Implementar `tests/unit/uploadImage.test.js` para verificar el helper `guardarAficheEvento` comprobando validación de extensiones (.jpg, .png, .webp), límites de 5 MB, rechazo de formatos no válidos y decodificación Base64, y verificar con `node --test tests/unit/uploadImage.test.js`
- [x] 1.3 Implementar `tests/unit/auth.test.js` para verificar la firma, decodificación de tokens JWT y la lógica del middleware `requireRole`, y verificar con `node --test tests/unit/auth.test.js`

## 2. Pruebas de Integración (`tests/integration/`)

- [x] 2.1 Consolidar `tests/integration/auth-registro.test.js` probando login con mayúsculas/minúsculas, normalización de contraseñas, registro institucional y registro de externos en base de datos PostgreSQL, y verificar con `node --test tests/integration/auth-registro.test.js`
- [x] 2.2 Consolidar `tests/integration/eventos-afiches.test.js` probando creación, edición, borrado de eventos y subida de afiches con registro en `imagen_evento`, y verificar con `node --test tests/integration/eventos-afiches.test.js`
- [x] 2.3 Consolidar `tests/integration/inscripciones.test.js` probando control de aforo en base de datos, transacción con concurrencia `FOR UPDATE` para el último cupo, cancelación y emisión de constancias, y verificar con `node --test tests/integration/inscripciones.test.js`
- [x] 2.4 Consolidar `tests/integration/historial-nomina.test.js` probando consulta de historial de eventos culminados y acceso restringido a la nómina completa de inscritos para roles docentes y directivos, y verificar con `node --test tests/integration/historial-nomina.test.js`

## 3. Pruebas End-to-End E2E (`tests/e2e/`)

- [x] 3.1 Implementar `tests/e2e/estudiante-flujo.test.js` simulando el viaje completo del estudiante: inicio de sesión -> búsqueda en catálogo -> reserva de vacante -> confirmación con constancia oficial -> cancelación y liberación de cupo en tiempo real, y verificar con `node --test tests/e2e/estudiante-flujo.test.js`
- [x] 3.2 Implementar `tests/e2e/admin-flujo.test.js` simulando el viaje completo del administrador: login administrativo -> creación de evento con afiche -> comprobación en catálogo público -> visualización de nómina alfabética de inscritos -> exportación de asistencia a formato CSV, y verificar con `node --test tests/e2e/admin-flujo.test.js`
- [x] 3.3 Implementar `tests/e2e/externo-flujo.test.js` simulando el viaje completo de estudiante externo: registro con selección de institución educativa y evento con convenio interescolar -> reserva de cupo y verificación de restricciones en eventos cerrados, y verificar con `node --test tests/e2e/externo-flujo.test.js`

## Workflow follow-up

- [x] 4.1 Configurar los scripts `"test:unit"`, `"test:integration"`, `"test:e2e"` y `"test"` en `package.json` para facilitar la ejecución granular o integral de la pirámide de pruebas.
- [x] 4.2 Ejecutar la suite completa (`npm test`) y validar la conformidad con `openspec validate pruebas-unitarias-integracion-e2e --strict`.
