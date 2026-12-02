# Proposal

## Why

El sistema Eventos Mariscalinos ya funciona en producción, pero no cuenta con datos de asistentes (usuarios de prueba) listos para demostrar y verificar todas sus funcionalidades de forma inmediata. Cualquier persona que quiera probar el sistema debe crear cuentas manualmente y ejecutar flujos completos desde cero, lo que hace lenta y propensa a errores la validación del MVP.

Se necesita un script de siembra (`seed`) con datos realistas y un conjunto completo de pruebas automatizadas (unitarias, integración y E2E) que cubran los escenarios reales de uso: inicio de sesión, creación de cuentas, inscripción a eventos, cancelación, descarga de constancias y exportación de asistencia.

## What Changes

- **Script de asistentes (`scripts/seed-asistentes.js`):** Genera automáticamente en la BD un conjunto de usuarios de prueba con nombres y datos reales del Colegio Mariscal Cáceres: administradores, docentes, estudiantes institucionales y estudiantes externos. Incluye credenciales documentadas listas para usar.
- **Script de datos de prueba (`scripts/seed-eventos-demo.js`):** Crea eventos de demostración en distintos estados (activo, cerrado, finalizado) con inscripciones y constancias ya generadas, para que el catálogo se vea poblado al arrancar.
- **Pruebas unitarias ampliadas (`tests/unit/`):** Nuevos tests unitarios para los módulos `csvSerializer`, `uploadImage` y `auth`, cubriendo casos límite con datos en español (tildes, eñes, grados escolares).
- **Pruebas de integración ampliadas (`tests/integration/`):** Tests de integración con datos reales de los asistentes semilla: login con cada rol, creación de eventos, inscripción concurrente y exportación CSV.
- **Pruebas E2E completas (`tests/e2e/`):** Flujos completos de cada actor (estudiante mariscalino, docente, administrador, externo) usando las cuentas semilla documentadas.
- **Documentación de asistentes (`docs/asistentes-prueba.md`):** Tabla con todas las cuentas generadas, credenciales, rol y casos de uso para facilitar las pruebas manuales.
- **Script npm `seed:asistentes`:** Comando en `package.json` para poblar la BD con un solo comando.

## Capabilities

### New Capabilities

- `datos-prueba-asistentes`: Gestión de datos semilla de asistentes (usuarios, eventos y constancias de prueba) para validar el sistema con escenarios reales.

### Modified Capabilities

*(Ninguna; no se modifican requisitos funcionales existentes.)*

## Impact

- **Scripts nuevos:** `scripts/seed-asistentes.js`, `scripts/seed-eventos-demo.js`
- **Tests nuevos/ampliados:** `tests/unit/`, `tests/integration/`, `tests/e2e/`
- **Documentación nueva:** `docs/asistentes-prueba.md`
- **`package.json`:** Nuevos scripts `seed:asistentes` y `seed:demo`
- **Sin cambios en backend ni frontend** — solo datos y tests
