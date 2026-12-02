# Spec Delta

## ADDED Requirements

### Requirement: RF-TEST-001 Pruebas Unitarias de Reglas de Negocio y Utilidades
El sistema DEBE (MUST) contar con una suite de pruebas unitarias automatizadas que valide el comportamiento de helpers puros, utilidades de almacenamiento y validación de imágenes, middleware de autorización basada en roles y cálculo de fechas y cupos, ejecutándose de forma aislada e instantánea sin dependencias externas obligatorias.

#### Scenario: Validación de fecha límite y cálculo de disponibilidad
- **WHEN** se evalúa la función de vencimiento de fecha límite con fechas pasadas y futuras
- **THEN** el sistema determina correctamente si el plazo de inscripción se encuentra abierto o vencido

#### Scenario: Validación y saneamiento de imágenes y afiches
- **WHEN** se invoca el validador de afiches con buffers válidos de JPG, PNG o WebP menores a 5 MB
- **THEN** la función genera la ruta relativa en disco, asigna la extensión correspondiente y calcula el tamaño en megabytes

#### Scenario: Rechazo unitario de archivos que superen 5 MB o formatos no admitidos
- **WHEN** se suministra un buffer que sobrepase los 5 MB o un archivo con extensión no autorizada (por ejemplo .pdf o .txt)
- **THEN** la función arroja una excepción con código de error HTTP 400 y mensaje descriptivo

---

### Requirement: RF-TEST-002 Pruebas de Integración de API y Base de Datos
El sistema DEBE (MUST) contar con una suite de pruebas de integración HTTP que verifique de extremo a extremo la capa de controladores, enrutadores Express y base de datos relacional PostgreSQL, garantizando la consistencia de datos, restricciones de clave foránea y aislamiento transaccional concurrente.

#### Scenario: Integración de autenticación y control de acceso
- **WHEN** se envían peticiones a los endpoints de inicio de sesión y registro con credenciales válidas e inválidas
- **THEN** los endpoints responden con los códigos de estado HTTP correctos (200, 201, 400, 401, 409) y emiten tokens JWT debidamente firmados

#### Scenario: Control transaccional de cupos con concurrencia
- **WHEN** múltiples peticiones concurrentes compiten por el último cupo disponible de un evento
- **THEN** la transacción con bloqueo `FOR UPDATE` confirma exactamente una inscripción con código 201 y rechaza las demás con código 409 ("Sin cupos")

#### Scenario: Gestión de eventos, afiches e historial
- **WHEN** un administrador crea un evento y asocia una imagen promocional
- **THEN** la base de datos almacena el registro en `evento` y `imagen_evento`, y las consultas de catálogo e historial retornan la URL del afiche

---

### Requirement: RF-TEST-003 Pruebas End-to-End (E2E) de Recorridos de Usuario
El sistema DEBE (MUST) contar con pruebas de flujo completo (End-to-End) que simulen los recorridos reales de los diferentes actores de la comunidad escolar: estudiante mariscalino, administrador escolar y estudiante de otra institución educativa.

#### Scenario: Recorrido E2E del Estudiante Mariscalino
- **WHEN** un estudiante inicia sesión, consulta eventos disponibles, reserva cupo, verifica su comprobante y posteriormente cancela la vacante
- **THEN** el sistema orquesta todo el ciclo confirmando la reserva, registrando la constancia y restaurando el aforo tras la cancelación

#### Scenario: Recorrido E2E del Administrador Escolar
- **WHEN** un administrador publica un evento con afiche, revisa la nómina de inscritos y exporta el reporte en formato CSV
- **THEN** el sistema valida que el evento sea visible públicamente con afiche y que la nómina incluya todos los participantes en el orden alfabético estipulado

