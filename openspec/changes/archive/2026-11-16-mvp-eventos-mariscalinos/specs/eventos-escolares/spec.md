# Spec Delta

## Purpose

Proveer la especificación funcional completa para el MVP de Eventos Mariscalinos, permitiendo a los estudiantes explorar eventos escolares, inscribirse y gestionar sus cupos de forma virtual y ordenada.

## ADDED Requirements

### Requirement: RF-001 Registro e inicio de sesión de estudiantes
El sistema DEBE (MUST) permitir que los estudiantes del Colegio Mariscal Cáceres inicien sesión con su cuenta institucional (`mariscal.edu.pe`). Asimismo, el sistema DEBE (MUST) permitir el registro e ingreso de estudiantes de otras instituciones educativas cuando el evento esté configurado como abierto a externos.

#### Scenario: Inicio de sesión con cuenta institucional
- **WHEN** un estudiante ingresa su correo institucional `@mariscal.edu.pe` y contraseña válida
- **THEN** el sistema inicia su sesión, muestra su perfil con grado y sección, y le permite inscribirse a eventos del colegio

#### Scenario: Registro de estudiante externo en evento abierto
- **WHEN** un estudiante de otra institución educativa se registra en un evento marcado como abierto a otras IE
- **THEN** el sistema registra sus datos y le permite acceder a la inscripción de dicho evento específico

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
