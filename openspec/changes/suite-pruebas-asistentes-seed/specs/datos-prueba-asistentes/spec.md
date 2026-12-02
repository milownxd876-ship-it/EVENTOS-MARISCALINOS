# Spec Delta

## Purpose

Proveer un conjunto reproducible de usuarios asistentes, eventos de demostración y pruebas automatizadas que permitan verificar todas las funcionalidades del MVP con datos reales del Colegio Mariscal Cáceres sin configuración manual.

## ADDED Requirements

### Requirement: RF-SEED-001 Script de siembra de asistentes reproducible
El sistema DEBE (MUST) contar con un script ejecutable (`npm run seed:asistentes`) que inserte en la base de datos un conjunto fijo de usuarios de prueba con roles diferenciados (administrador, docente, estudiante institucional, estudiante externo), credenciales documentadas y datos escolares reales, sin duplicar registros si ya existen.

#### Scenario: Ejecución del script de asistentes en BD vacía
- **WHEN** se ejecuta `npm run seed:asistentes` en una base de datos sin usuarios de prueba
- **THEN** el sistema crea todos los asistentes definidos con sus credenciales y roles correctos, e imprime un resumen de los usuarios creados

#### Scenario: Ejecución idempotente del script
- **WHEN** se ejecuta `npm run seed:asistentes` en una base de datos que ya tiene los asistentes
- **THEN** el sistema no duplica registros ni lanza errores, e informa que los datos ya existen

---

### Requirement: RF-SEED-002 Asistentes con credenciales documentadas para pruebas manuales
El sistema DEBE (MUST) generar y documentar al menos un usuario por cada rol del sistema (administrador, docente, estudiante mariscalino, estudiante externo) con credenciales fijas y legibles, disponibles en `docs/asistentes-prueba.md`.

#### Scenario: Consulta de credenciales de prueba
- **WHEN** un evaluador abre `docs/asistentes-prueba.md`
- **THEN** encuentra una tabla con correo, contraseña, rol, grado/sección e institución de cada asistente semilla

#### Scenario: Inicio de sesión con asistente docente
- **WHEN** se usa la credencial del asistente docente documentado en el formulario de login
- **THEN** el sistema autentica correctamente y muestra el panel de administración con el rol `docente`

#### Scenario: Inicio de sesión con asistente estudiante
- **WHEN** se usa la credencial del asistente estudiante documentado en el formulario de login
- **THEN** el sistema autentica correctamente y muestra el catálogo con opciones de inscripción

---

### Requirement: RF-SEED-003 Script de eventos de demostración
El sistema DEBE (MUST) contar con un script (`npm run seed:demo`) que cree eventos escolares en distintos estados (activo con cupos, agotado, cerrado por fecha, finalizado) con inscripciones y constancias ya generadas, para que el catálogo se vea completamente poblado.

#### Scenario: Catálogo poblado tras ejecutar seed de demo
- **WHEN** se ejecuta `npm run seed:demo` y se accede al catálogo
- **THEN** el catálogo muestra al menos cuatro eventos en distintos estados con sus datos completos

---

### Requirement: RF-SEED-004 Pruebas automatizadas con datos de asistentes reales
El sistema DEBE (MUST) contar con pruebas de integración y E2E que utilicen las credenciales de los asistentes semilla para verificar el inicio de sesión, la creación de cuentas nuevas, la inscripción a eventos y la descarga de constancias con datos en español.

#### Scenario: Test de login con cada rol de asistente
- **WHEN** se ejecuta la suite `npm run test:integration`
- **THEN** todos los tests de autenticación con credenciales de asistentes (admin, docente, estudiante) pasan sin errores

#### Scenario: Test de creación de cuenta nueva con datos reales
- **WHEN** se ejecuta el test de registro con nombre, apellido y grado en español (tildes, eñes)
- **THEN** la cuenta se crea correctamente y el sistema devuelve token JWT válido

#### Scenario: Test E2E del flujo completo del docente
- **WHEN** se ejecuta `npm run test:e2e`
- **THEN** el flujo del docente (login → crear evento → ver inscritos → exportar CSV) pasa completamente
