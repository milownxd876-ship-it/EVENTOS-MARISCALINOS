# Spec Delta

## ADDED Requirements

### Requirement: RF-006 Historial de eventos pasados y lista de inscritos para archivo
El sistema DEBE (MUST) mostrar el historial de eventos escolares pasados cuya fecha de finalización haya concluido y permitir a los administradores y docentes autorizados consultar la nómina completa de estudiantes que se inscribieron en cada actividad para fines de archivo escolar y estadísticas.

#### Scenario: Consulta de catálogo histórico de eventos pasados
- **WHEN** un usuario accede a la sección o filtro de "Eventos Pasados"
- **THEN** el sistema despliega únicamente los eventos cuya fecha de finalización es anterior a la fecha y hora actual o cuyo estado es "finalizado"

#### Scenario: Consulta de nómina de inscritos por administradores
- **WHEN** un usuario con rol de administrador o docente solicita ver los inscritos de un evento finalizado
- **THEN** el sistema muestra la lista completa de estudiantes registrados con sus nombres, apellidos, correo institucional, grado y sección, institución y estado de inscripción

#### Scenario: Restricción de nómina de inscritos a estudiantes
- **WHEN** un usuario con rol de estudiante intenta consultar la nómina administrativa de inscritos de un evento
- **THEN** el sistema deniega el acceso respondiendo con código HTTP 403 Forbidden y mensaje de permiso denegado

---

### Requirement: RF-014 Adjuntar imágenes o afiches promocionales a cada evento
El sistema DEBE (MUST) permitir a los administradores y docentes adjuntar una imagen o afiche promocional oficial a cada evento escolar en formatos JPG, PNG o WebP con un tamaño máximo de 5 MB, desplegándola en las tarjetas del catálogo y en la ficha detallada de la actividad.

#### Scenario: Carga exitosa de afiche promocional
- **WHEN** un administrador sube un archivo de imagen en formato JPG, PNG o WebP de tamaño menor o igual a 5 MB al crear o editar un evento
- **THEN** el sistema almacena la imagen en el directorio estático seguro, registra la referencia en la base de datos y la asocia como imagen principal del evento

#### Scenario: Rechazo de archivo que excede el límite de 5 MB o formato no permitido
- **WHEN** un usuario intenta adjuntar un archivo que supera los 5 MB o cuyo formato no es JPG, PNG ni WebP
- **THEN** el sistema rechaza la carga devolviendo un código HTTP 400 Bad Request y un mensaje de error explicativo

#### Scenario: Visualización del afiche en el catálogo escolar
- **WHEN** un usuario navega por la portada o el catálogo de eventos
- **THEN** las tarjetas de los eventos con afiche adjunto muestran la imagen promocional correspondiente y, si no cuentan con afiche, exhiben el estilo visual por defecto de su categoría

