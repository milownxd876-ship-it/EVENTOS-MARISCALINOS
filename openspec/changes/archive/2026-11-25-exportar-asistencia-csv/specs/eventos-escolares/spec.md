# Spec Delta

## ADDED Requirements

### Requirement: RF-012 Exportación de lista de inscritos y asistencia en CSV/Excel
El sistema DEBE (MUST) permitir a los usuarios con rol de administrador o docente descargar la lista oficial de inscritos y asistencia de cualquier evento en formato CSV compatible con Microsoft Excel, incluyendo datos del estudiante, estado de vacante y casillero de verificación presencial.

#### Scenario: Exportación exitosa de lista de asistencia por administrador o docente
- **WHEN** un usuario autenticado con rol `administrador` o `docente` solicita la exportación de asistencia de un evento existente mediante `GET /api/eventos/:id/exportar-asistencia`
- **THEN** el sistema genera y devuelve un archivo CSV con prefijo BOM UTF-8 (`\uFEFF`), encabezados con metadatos del evento (título, lugar, fecha y total de inscritos), columnas tabulares (`N°`, `Nombres`, `Apellidos`, `Correo Institucional`, `Institución Educativa`, `Grado y Sección`, `Fecha de Inscripción`, `Estado`, `Código de Constancia`, `Asistencia [ ]`) y cabeceras HTTP `Content-Disposition: attachment; filename="asistencia-evento-<id>-<fecha>.csv"`

#### Scenario: Rechazo de exportación a usuarios no autorizados o estudiantes
- **WHEN** un usuario sin sesión activa o con rol de `estudiante` intenta acceder al endpoint `GET /api/eventos/:id/exportar-asistencia`
- **THEN** el sistema deniega el acceso respondiendo con código HTTP 401 Unauthorized o 403 Forbidden y mensaje de error de permisos

#### Scenario: Compatibilidad de codificación UTF-8 con Microsoft Excel
- **WHEN** el archivo CSV exportado contiene caracteres especiales en español (como tildes, eñes o expresiones de grado como "5.° A") y es abierto en Microsoft Excel
- **THEN** el prefijo BOM (`\uFEFF`) asegura que Excel interprete el archivo en codificación UTF-8 sin corrupción de caracteres ni distorsión en la separación de columnas por comas

