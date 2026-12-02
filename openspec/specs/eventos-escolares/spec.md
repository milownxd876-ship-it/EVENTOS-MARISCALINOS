# eventos-escolares Specification

## Purpose

Proveer la especificación funcional completa para el MVP de Eventos Mariscalinos, permitiendo a los estudiantes explorar eventos escolares, inscribirse y gestionar sus cupos de forma virtual y ordenada.

## Requirements

### Requirement: RF-001 Registro e inicio de sesión de estudiantes
El sistema DEBE (MUST) permitir que los estudiantes del Colegio Mariscal Cáceres inicien sesión con su cuenta institucional (`mariscal.edu.pe`) o se registren con su grado y sección. Asimismo, el sistema DEBE (MUST) permitir el registro e ingreso de estudiantes de otras instituciones educativas mediante un formulario adaptativo que solicita el evento abierto y su colegio de origen.

#### Scenario: Inicio de sesión con cuenta institucional
- **WHEN** un estudiante ingresa su correo institucional `@mariscal.edu.pe` y contraseña correcta en el formulario de login
- **THEN** el sistema inicia su sesión, muestra su perfil con grado y sección, exhibe la insignia de rol y le permite inscribirse a eventos del colegio

#### Scenario: Registro de estudiante externo en evento abierto
- **WHEN** un estudiante de otra institución educativa se registra en un evento marcado como abierto a otras IE ingresando el nombre de su colegio y seleccionando el evento
- **THEN** el sistema registra sus datos, asocia la institución educativa externa y le permite acceder a la inscripción de dicho evento específico

#### Scenario: Notificación clara ante error de credenciales en login
- **WHEN** un usuario ingresa una contraseña incorrecta o un correo no registrado en el formulario de inicio de sesión
- **THEN** el sistema mantiene visible el formulario de login, muestra un mensaje de error legible en pantalla indicando que las credenciales son inválidas y permite reintentar el ingreso de inmediato

#### Scenario: Registro directo de estudiante con correo institucional
- **WHEN** un nuevo estudiante se registra completando nombres, apellidos, correo `@mariscal.edu.pe`, contraseña y grado/sección
- **THEN** el sistema asocia automáticamente la cuenta a la Institución Educativa Mariscal Cáceres, crea el usuario con rol de estudiante e inicia su sesión automáticamente

---

### Requirement: RF-002 Información precisa y completa de cada evento
El sistema DEBE (MUST) mostrar información clara y detallada de cada evento escolar, incluyendo título, descripción, categoría, lugar, fecha, hora y cupo disponible, sin inconsistencias ni faltas ortográficas.

#### Scenario: Visualización de información completa del evento
- **WHEN** un usuario hace clic en "Ver detalles" de un evento en el catálogo
- **THEN** el sistema abre una ventana con la fecha y hora exacta, lugar físico dentro o fuera de la IE, descripción detallada, fecha límite y estado de vacantes

---

### Requirement: RF-003 Control y cierre automático por fecha límite de inscripción
El sistema DEBE (MUST) registrar y validar una fecha límite de inscripción para cada evento. Al cumplirse o superarse dicha fecha, el sistema DEBE (MUST) realizar el cierre y bloqueo automático de inscripciones sin requerir intervención manual del administrador.

#### Scenario: Cierre automático al vencer la fecha límite
- **WHEN** transcurre el tiempo y la fecha/hora actual es mayor o igual a la `fecha_limite_inscripcion` de un evento
- **THEN** el sistema bloquea automáticamente la inscripción en el catálogo y rechaza cualquier solicitud de registro con estado "Inscripción cerrada"

#### Scenario: Intento de inscripción después de la fecha límite
- **WHEN** un estudiante intenta inscribirse a un evento cuya fecha límite de inscripción ya venció
- **THEN** el sistema deshabilita el botón de inscripción, muestra el mensaje "Inscripción cerrada" e impide el registro

---

### Requirement: RF-004 Administración de eventos escolares (CRUD)
El sistema DEBE (MUST) permitir a los usuarios con rol de Administrador o Docente autorizado crear nuevos eventos, modificar eventos existentes y eliminarlos cuando sea necesario.

#### Scenario: Creación exitosa de un evento por el administrador
- **WHEN** un usuario con rol de administrador completa el formulario con título, categoría, lugar, fecha, hora, fecha límite y cupo máximo, y presiona "Publicar evento"
- **THEN** el sistema guarda el evento, lo publica en el catálogo escolar y emite una notificación para los estudiantes

#### Scenario: Eliminación de evento por el administrador
- **WHEN** un administrador selecciona un evento y confirma la acción "Eliminar evento"
- **THEN** el sistema retira el evento del catálogo y cancela los registros asociados

---

### Requirement: RF-005 Notificaciones dentro de la plataforma
El sistema DEBE (MUST) generar notificaciones visibles para los estudiantes dentro de la plataforma cuando se publique un nuevo evento o cuando se confirme o cancele una inscripción.

#### Scenario: Notificación al confirmar inscripción
- **WHEN** un estudiante completa su inscripción a un evento escolar
- **THEN** el sistema agrega una notificación a su lista de avisos con el título "Inscripción confirmada" y marca un indicador visual de aviso nuevo

---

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

---

### Requirement: RF-007 Cancelación voluntaria de inscripción con liberación de cupo
El sistema DEBE (MUST) permitir a los estudiantes cancelar su inscripción a un evento antes de la fecha límite establecida, liberando de forma inmediata y automática la vacante para otro estudiante.

#### Scenario: Cancelación previa a la fecha límite
- **WHEN** un estudiante inscrito hace clic en "Cancelar inscripción" antes de que venza el plazo límite
- **THEN** el sistema cambia el estado de la inscripción a "cancelada", suma una vacante disponible al evento y notifica al estudiante

---

### Requirement: RF-008 Catálogo de eventos con filtros y búsqueda
El sistema DEBE (MUST) ofrecer un catálogo visual con todos los eventos disponibles, permitiendo filtrar por categoría (Cultura, Deporte, Arte, Ciencia, Académico), filtrar por fecha, estado (abierto o agotado) y buscar por palabras clave en el título.

#### Scenario: Búsqueda y filtrado simultáneo
- **WHEN** un estudiante escribe un término en la barra de búsqueda y selecciona una categoría específica
- **THEN** el catálogo actualiza la vista mostrando únicamente los eventos que coinciden con ambos criterios

---

### Requirement: RF-009 Emisión de constancia o comprobante de inscripción bajo demanda
El sistema DEBE (MUST) generar un comprobante de inscripción individual con los datos del estudiante, nombre del evento, fecha, lugar y un código de verificación único. El comprobante DEBE (MUST) generarse bajo demanda en formato PDF en el momento en que el usuario solicita su descarga, sin persistir archivos PDF estáticos en el servidor.

#### Scenario: Descarga de constancia generada bajo demanda
- **WHEN** un estudiante inscrito presiona el botón "Descargar constancia"
- **THEN** el sistema genera dinámicamente en memoria/stream el archivo PDF con su nombre, código único de constancia (ej. `MC-E1-xxxxx`) y datos del evento, iniciando la descarga directa del documento

---

### Requirement: RF-010 Diferenciación de roles de usuario
El sistema DEBE (MUST) contar con roles diferenciados de Estudiante, Docente y Administrador, restringiendo las acciones de creación y gestión de eventos exclusivamente a los roles autorizados.

#### Scenario: Restricción de funciones administrativas a estudiantes
- **WHEN** un usuario autenticado como Estudiante navega por la plataforma
- **THEN** el sistema solo le muestra opciones para explorar eventos, inscribirse y ver su perfil, sin acceso a la barra ni a formularios de administración

---

### Requirement: RF-011 Conteo de cupos en tiempo real y bloqueo por capacidad
El sistema DEBE (MUST) calcular y mostrar el número de cupos disponibles y ocupados para cada evento. Cuando los inscritos alcancen el cupo máximo permitido, el sistema DEBE (MUST) bloquear nuevas solicitudes de inmediato.

#### Scenario: Bloqueo de evento con cupo lleno
- **WHEN** se confirma la última vacante disponible de un evento escolar
- **THEN** el sistema actualiza el estado a "Cupos agotados", desactiva el botón de inscripción para otros estudiantes y muestra la barra de ocupación al 100%

---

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

---

### Requirement: RF-013 Perfil del estudiante con historial de inscripciones
El sistema DEBE (MUST) proporcionar un panel de perfil donde el estudiante pueda consultar sus datos personales y el historial de sus inscripciones, clasificadas en activas (confirmadas) y canceladas.

#### Scenario: Consulta de inscripciones en el perfil
- **WHEN** el estudiante accede a la sección "Mis inscripciones"
- **THEN** el sistema despliega la lista de eventos en los que está registrado con sus fechas y estados correspondientes

---

### Requirement: RF-015 Página de inicio con eventos destacados y próximos
El sistema DEBE (MUST) contar con una portada de bienvenida que exhiba una cabecera con el lema del colegio, métricas rápidas (próximos eventos, cupos totales) y tarjetas de eventos destacados y más cercanos.

#### Scenario: Acceso a la página principal
- **WHEN** cualquier usuario entra a la dirección principal del sitio web
- **THEN** el sistema presenta el banner informativo escolar, el resumen de próximos eventos y accesos directos al catálogo y al perfil

---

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
- **THEN** la base de datos almacena el registro en `evento` e `imagen_evento`, y las consultas de catálogo e historial retornan la URL del afiche

---

### Requirement: RF-TEST-003 Pruebas End-to-End (E2E) de Recorridos de Usuario
El sistema DEBE (MUST) contar con pruebas de flujo completo (End-to-End) que simulen los recorridos reales de los diferentes actores de la comunidad escolar: estudiante mariscalino, administrador escolar y estudiante de otra institución educativa.

#### Scenario: Recorrido E2E del Estudiante Mariscalino
- **WHEN** un estudiante inicia sesión, consulta eventos disponibles, reserva cupo, verifica su comprobante y posteriormente cancela la vacante
- **THEN** el sistema orquesta todo el ciclo confirmando la reserva, registrando la constancia y restaurando el aforo tras la cancelación

#### Scenario: Recorrido E2E del Administrador Escolar
- **WHEN** un administrador publica un evento con afiche, revisa la nómina de inscritos y exporta el reporte en formato CSV
- **THEN** el sistema valida que el evento sea visible públicamente con afiche y que la nómina incluya todos los participantes en el orden alfabético estipulado

---

### Requirement: RNF-Persistencia en PostgreSQL con DATABASE_URL
El sistema DEBE (MUST) persistir todos los datos de eventos, usuarios e inscripciones en PostgreSQL 16 y obtener la conexión exclusivamente de la variable `DATABASE_URL`, sin credenciales en el código. Las variables opcionales `DATABASE_SSL` y `PGPOOL_MAX` controlan SSL y el pool de conexiones.

#### Scenario: Conexión exitosa a PostgreSQL
- **WHEN** el backend inicia con `DATABASE_URL` válida en el entorno
- **THEN** el sistema establece conexión con PostgreSQL `eventos_mariscalinos` y ejecuta `SELECT 1` antes de reportar salud

#### Scenario: Falta de DATABASE_URL
- **WHEN** el backend inicia sin `DATABASE_URL` definida
- **THEN** el sistema detiene el arranque y reporta error de configuración sin usar valores fijos

---

### Requirement: RNF-Modelo relacional de 10 tablas
El sistema DEBE (MUST) modelar los datos en las 10 tablas del Modelo Entidad-Relación: `institucion_educativa`, `rol`, `usuario`, `categoria`, `evento`, `inscripcion`, `constancia`, `imagen_evento`, `notificacion` y `log_auditoria`, con claves foráneas e integridad referencial.

#### Scenario: Integridad referencial de inscripciones
- **WHEN** se registra una inscripción con usuario o evento inexistentes
- **THEN** PostgreSQL rechaza la operación por violación de clave foránea

#### Scenario: Prevención de inscripción duplicada
- **WHEN** un estudiante intenta inscribirse dos veces con estado `confirmada` al mismo evento
- **THEN** el sistema rechaza el duplicado mediante el índice único parcial en `inscripcion`

---

### Requirement: RNF-Integridad de cupos en tiempo real
El sistema DEBE (MUST) calcular cupos disponibles como `cupo_maximo - COUNT(inscripciones confirmadas)` y confirmar cada inscripción en transacción con bloqueo de fila del evento, evitando sobreventa ante solicitudes simultáneas.

#### Scenario: Dos solicitudes simultáneas al último cupo
- **WHEN** dos estudiantes solicitan al mismo tiempo la última vacante de un evento
- **THEN** el sistema confirma solo una inscripción y bloquea la otra por cupo agotado

