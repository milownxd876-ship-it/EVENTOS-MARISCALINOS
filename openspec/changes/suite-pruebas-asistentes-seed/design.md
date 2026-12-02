# Design

## Context

El proyecto ya tiene `scripts/seed.js` con tres usuarios básicos (admin, docente, estudiante) y una suite de pruebas organizada en `tests/unit/`, `tests/integration/` y `tests/e2e/`. Los tests existentes crean y eliminan sus propios datos en cada ejecución, pero no existe una capa de asistentes persistentes listos para pruebas manuales ni un catálogo de eventos de demostración preconfigurado.

La base de datos usa PostgreSQL con las 10 tablas del MER: `usuario`, `rol`, `institucion_educativa`, `evento`, `categoria`, `inscripcion`, `constancia`, `imagen_evento`, `notificacion`, `log_auditoria`. Los passwords se almacenan con bcryptjs (10 rondas).

## Goals / Non-Goals

**Goals:**
- Script idempotente de asistentes con 8-10 usuarios de prueba que cubran todos los roles y tipos (institucional + externo)
- Script de eventos demo con al menos 5 eventos en estados distintos y algunas inscripciones pre-generadas
- Documento `docs/asistentes-prueba.md` con tabla de credenciales lista para usar
- Tests de integración que usen las credenciales de los asistentes semilla (en lugar de crear cuentas descartables)
- Test E2E del flujo docente: login → crear evento → ver inscritos → exportar CSV

**Non-Goals:**
- No se modifica el backend ni el frontend
- No se crean fixtures de imágenes (los eventos demo no tendrán afiches)
- No se implementa autorreset de la BD entre tests (los tests existentes ya hacen su propio teardown)

## Decisions

### 1. Script idempotente con `ON CONFLICT DO NOTHING`
Reutilizar el patrón de `scripts/seed.js` usando `ON CONFLICT (correo) DO NOTHING` para todos los usuarios. Para eventos, usar un campo `titulo` único controlado por timestamp fijo (año 2026) que identifique los registros demo.

**Alternativa descartada:** Borrar y recrear toda la BD — demasiado destructivo para un entorno donde ya hay datos reales de sesiones de prueba.

### 2. Asistentes con nombres escolares reales en español
Los asistentes usarán nombres peruanos con tildes y eñes (Lucía, Jóse, Muñoz, Ñaupas) para validar que el sistema maneja correctamente UTF-8 en todos los puntos: BD, JWT payload, CSV de asistencia.

**Tabla de asistentes a crear:**

| Correo | Contraseña | Rol | Grado |
|--------|------------|-----|-------|
| `director@mariscal.edu.pe` | `Director123!` | administrador | — |
| `prof.garcia@mariscal.edu.pe` | `Docente123!` | docente | — |
| `prof.munoz@mariscal.edu.pe` | `Docente123!` | docente | — |
| `lucia.quispe@mariscal.edu.pe` | `Lucia123!` | estudiante | `4.° A` |
| `jose.mamani@mariscal.edu.pe` | `Jose123!` | estudiante | `5.° B` |
| `ana.flores@mariscal.edu.pe` | `Ana123!` | estudiante | `3.° C` |
| `carlos.ñaupas@mariscal.edu.pe` | `Carlos123!` | estudiante | `4.° B` |
| `sofia@colegio-san-carlos.edu.pe` | `Sofia123!` | estudiante | — |

### 3. Tests de integración reutilizan credenciales semilla
En lugar de registrar usuarios temporales con `ts = Date.now()`, los nuevos tests de integración usan directamente las credenciales documentadas (`prof.garcia@mariscal.edu.pe`, `lucia.quispe@mariscal.edu.pe`, etc.). Esto hace los tests más legibles y alineados con los flujos reales.

### 4. Test E2E del docente como nuevo archivo `tests/e2e/docente-flujo.test.js`
El flujo docente (crear evento → ver inscritos → exportar CSV) no existe como E2E dedicado. Se crea `tests/e2e/docente-flujo.test.js` que reutiliza las cuentas semilla.

## Risks / Trade-offs

- **[Dependencia de datos semilla en tests]** → Los tests de integración nuevos fallarán si el script `seed:asistentes` no se ejecutó antes. Mitigación: documentar el orden en el README y en el `package.json` como prerequisito.
- **[Contraseñas en texto plano en docs]** → `docs/asistentes-prueba.md` lista contraseñas en claro. Son datos de prueba, no de producción, así que el riesgo es aceptable. Mitigación: añadir un aviso en el documento de que son credenciales exclusivas para entorno de desarrollo.
