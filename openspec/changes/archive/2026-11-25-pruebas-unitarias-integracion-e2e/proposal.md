# Proposal: Pirámide Completa de Pruebas (Unitarias, Integración y End-to-End E2E)

## Motivación
Para garantizar la fiabilidad, robustez y calidad integral del sistema escolar **Eventos Mariscalinos**, se requiere implementar una suite completa de pruebas estructurada bajo la pirámide de pruebas de software:
1. **Pruebas Unitarias**: Validar la lógica aislada de helpers, funciones puras de fechas, aforos, algoritmos de cupos, validadores de archivos de imagen y middlewares de control de acceso.
2. **Pruebas de Integración**: Verificar la interacción entre la capa HTTP Express, los controladores, la base de datos PostgreSQL, la integridad referencial, transacciones concurrentes con bloqueos pesimistas (`FOR UPDATE`), y servicios de persistencia en disco.
3. **Pruebas End-to-End (E2E)**: Validar los recorridos completos de usuario (estudiante institucional, estudiante externo y docente/administrador) simulando de punta a punta la navegación por el catálogo, inscripciones en tiempo real, emisión de constancias, gestión de eventos con afiches promocionales y exportación de nómina.

## Alcance
- **Capa Unitaria (`tests/unit/`)**:
  - `tests/unit/cupos.test.js`: Validación de fechas límites de inscripción, cálculo de aforo disponible y reglas matemáticas de cupos.
  - `tests/unit/uploadImage.test.js`: Validación exhaustiva de tipos MIME (`image/png`, `image/jpeg`, `image/webp`), extensiones, límite de 5 MB, decodificación Base64 y generación de nombres únicos.
  - `tests/unit/auth.test.js`: Generación de tokens JWT, decodificación, validación de expiración y filtrado por roles (`administrador`, `docente`, `estudiante`).
- **Capa de Integración (`tests/integration/`)**:
  - `tests/integration/auth-registro.test.js`: Login con correo institucional, registro de estudiantes mariscalinos y externos con vinculación a instituciones y eventos abiertos.
  - `tests/integration/eventos-afiches.test.js`: CRUD administrativo de eventos, validación de fechas cronológicas, subida y asociación de imágenes a `imagen_evento`.
  - `tests/integration/inscripciones-concurrencia.test.js`: Transacciones con control de cupos, prevención de sobreventa bajo concurrencia simétrica, cancelación y generación de constancias.
  - `tests/integration/historial-nomina.test.js`: Consulta de eventos finalizados y consulta protegida de la lista completa de inscritos.
- **Capa End-to-End E2E (`tests/e2e/`)**:
  - `tests/e2e/estudiante-flujo.test.js`: Journey completo del estudiante (autenticación -> búsqueda en catálogo -> reserva de cupo -> obtención de constancia con código de verificación -> cancelación y reversión de cupo).
  - `tests/e2e/admin-flujo.test.js`: Journey completo del administrador (login -> creación de evento con afiche promocional -> verificación en catálogo público -> consulta de nómina de inscritos -> exportación a archivo CSV -> cierre/historial).
  - `tests/e2e/externo-flujo.test.js`: Journey completo de estudiante foráneo (registro en evento abierto -> validación de acceso limitado a actividades con convenio interescolar).
- **Scripts de Automatización (`package.json`)**:
  - `npm run test:unit`
  - `npm run test:integration`
  - `npm run test:e2e`
  - `npm test` (ejecución orquestada de las 3 capas).

