# Design

## Context

Este diseño define la arquitectura técnica y el modelo de datos para el MVP de Eventos Mariscalinos, derivado directamente del levantamiento de requisitos funcionales y el diagrama entidad-relación de `docs/RF_Eventos_Mariscalinos.md`. El backend se ejecutará sobre Node.js y persistirá la información en PostgreSQL 16, utilizando `DATABASE_URL` como única fuente de configuración de conexión.

## Goals / Non-Goals

**Goals:**
- Estructurar el almacenamiento relacional en PostgreSQL de acuerdo estricto con las 10 tablas definidas en el diagrama entidad-relación oficial.
- Asegurar la integridad referencial para evitar inconsistencias en cupos, inscripciones duplicadas y eventos sin organizador.
- Centralizar la configuración de conexión en la variable de entorno `DATABASE_URL`, sin credenciales dentro del repositorio.
- Proveer un diseño técnico simple, mantenible y accesible para navegadores web estándar.

**Non-Goals:**
- No implementar bases de datos no relacionales ni esquemas desnormalizados en esta etapa.
- No incluir pasarelas de pago, servicios externos de envío masivo de correos de pago ni almacenamiento en la nube de afiches pesados.
- No contemplar replicación, clúster de alta disponibilidad ni particionamiento de tablas durante el MVP.

## Arquitectura de Base de Datos (PostgreSQL)

### Motor y conexión

- **Motor:** PostgreSQL 16 o superior, base de datos única `eventos_mariscalinos`.
- **Acceso desde el backend:** Node.js mediante el driver `pg` y un `Pool` de conexiones reutilizable.
- **Configuración:** la cadena de conexión se lee exclusivamente de `DATABASE_URL`; ningún usuario, contraseña o host se escribe en el código.
- **Esquema:** `public`, con nombres de tablas y columnas en `snake_case`.
- **Zona horaria:** todas las fechas se almacenan como `TIMESTAMPTZ` en UTC y se convierten en la interfaz según la zona del usuario.
- **SSL:** obligatorio en producción (`sslmode=require`); deshabilitado solo en desarrollo local.

### Variables de entorno

| Variable | Obligatoria | Ejemplo | Descripción |
|---|---|---|---|
| `DATABASE_URL` | Sí | `postgresql://eventos_user:clave@localhost:5432/eventos_mariscalinos` | Cadena de conexión completa a PostgreSQL. En producción debe incluir `?sslmode=require`. |
| `DATABASE_SSL` | No | `true` | Fuerza el uso de SSL. Por defecto `false` en desarrollo y `true` en producción. |
| `PGPOOL_MAX` | No | `10` | Número máximo de conexiones simultáneas del pool. |
| `NODE_ENV` | No | `development` | Determina la configuración de SSL, logs y manejo de errores. |

Reglas de configuración:

- El archivo `.env` se mantiene fuera del repositorio (`.gitignore`) y se versiona únicamente `.env.example` sin credenciales reales.
- El usuario de base de datos de la aplicación debe tener privilegios mínimos sobre el esquema `public` (sin superusuario).
- Las migraciones se ejecutan con un usuario distinto o con permisos elevados solo durante el despliegue.

### Migraciones y seeds

- **Migraciones SQL versionadas:** `db/migrations/NNNN_descripcion.up.sql` y `.down.sql`, aplicadas con `node-pg-migrate` (o el runner SQL elegido por el equipo).
- **Seeds:** `db/seeds/` con datos iniciales idempotentes (IE, roles y categorías estándar).
- **Orden de despliegue:** respaldo → migraciones → seeds → verificación de salud (`SELECT 1`) → reinicio del backend.
- **Reversión:** cada migración debe incluir su `down`; ante fallo en producción se restaura el respaldo previo.

### Pool y transacciones

- El pool se inicializa una sola vez por proceso con `max = PGPOOL_MAX`, `idleTimeoutMillis = 30000` y `connectionTimeoutMillis = 5000`.
- Toda inscripción se ejecuta dentro de una transacción que bloquea la fila del evento:

```sql
BEGIN;
SELECT cupo_maximo FROM evento WHERE id_evento = $1 FOR UPDATE;
SELECT COUNT(*) FROM inscripcion
  WHERE id_evento = $1 AND estado = 'confirmada';
-- Validar fecha límite y cupo disponible en la aplicación.
INSERT INTO inscripcion (id_usuario, id_evento) VALUES ($2, $1);
COMMIT;
```

- La cancelación también es transaccional: actualiza `estado = 'cancelada'` y `fecha_cancelacion`, liberando el cupo de inmediato.
- Las lecturas del catálogo no bloquean filas y usan los índices definidos en la sección de DDL.

### Operación y respaldo

- Respaldo automático diario con `pg_dump` (RNF-009), retención mínima de 30 días.
- Monitoreo básico de conexiones activas, consultas lentas y errores del pool.
- Health check del backend: `SELECT 1` contra PostgreSQL antes de reportar estado saludable.

## Modelo de Datos (Diagrama Entidad-Relación)

A continuación se detallan las tablas, campos, tipos y relaciones definidas en el documento oficial del proyecto:

### 1. Tablas y Atributos

| Tabla | Campo | Tipo | Clave / Restricción | Descripción |
|---|---|---|---|---|
| **INSTITUCION_EDUCATIVA** | `id_ie` | int | PK | Identificador único de la institución escolar |
| | `nombre` | string | Not Null | Nombre oficial de la IE (ej. Colegio Mariscal Cáceres) |
| | `dominio_correo` | string | Not Null | Dominio institucional para validar alumnos (ej. `mariscal.edu.pe`) |
| | `direccion` | string | | Ubicación física de la institución |
| **ROL** | `id_rol` | int | PK | Identificador del rol de usuario |
| | `nombre` | string | Not Null | Nombre del rol (`estudiante`, `docente`, `administrador`) |
| | `descripcion` | string | | Descripción de los permisos del rol |
| **USUARIO** | `id_usuario` | int | PK | Identificador único del usuario |
| | `id_ie` | int | FK -> `INSTITUCION_EDUCATIVA` | Institución a la que pertenece |
| | `id_rol` | int | FK -> `ROL` | Rol asignado al usuario |
| | `nombres` | string | Not Null | Nombres del estudiante o docente |
| | `apellidos` | string | Not Null | Apellidos del estudiante o docente |
| | `correo` | string | Not Null, Unique | Correo institucional o personal autorizado |
| | `contrasena_hash` | string | Not Null | Contraseña cifrada del usuario |
| | `grado_seccion` | string | | Grado y sección escolar (ej. "5.° A") |
| | `acepta_privacidad` | boolean | Default false | Confirmación de política de privacidad de datos |
| | `fecha_registro` | datetime | Default now | Fecha y hora de alta en el sistema |
| **CATEGORIA** | `id_categoria` | int | PK | Identificador de la categoría temática |
| | `nombre` | string | Not Null | Categoría (`Cultura`, `Deporte`, `Arte`, `Ciencia`, `Académico`) |
| | `descripcion` | string | | Descripción de la categoría |
| **EVENTO** | `id_evento` | int | PK | Identificador del evento escolar |
| | `id_categoria` | int | FK -> `CATEGORIA` | Categoría temática del evento |
| | `id_creador` | int | FK -> `USUARIO` | Usuario docente/administrador que creó el evento |
| | `id_ie` | int | FK -> `INSTITUCION_EDUCATIVA` | IE organizadora del evento |
| | `titulo` | string | Not Null | Nombre del evento escolar |
| | `descripcion` | text | Not Null | Resumen y detalles de la actividad |
| | `lugar` | string | Not Null | Espacio físico (ej. Patio principal, Loza deportiva) |
| | `fecha_inicio` | datetime | Not Null | Fecha y hora de inicio de la actividad |
| | `fecha_fin` | datetime | | Fecha y hora de término de la actividad |
| | `fecha_limite_inscripcion` | datetime | Not Null | Límite improrrogable para recibir inscripciones |
| | `cupo_maximo` | int | Not Null, > 0 | Cantidad total de vacantes permitidas |
| | `es_abierto_otras_ie` | boolean | Default false | Permite o restringe participación a externos |
| | `es_destacado` | boolean | Default false | Si se muestra en la sección principal de portada |
| | `estado` | string | Not Null | Estado (`activo`, `cerrado`, `finalizado`) |
| **INSCRIPCION** | `id_inscripcion` | int | PK | Identificador único de la inscripción |
| | `id_usuario` | int | FK -> `USUARIO` | Alumno que solicita el cupo |
| | `id_evento` | int | FK -> `EVENTO` | Evento al que se inscribe |
| | `fecha_inscripcion` | datetime | Default now | Fecha y hora del registro de vacante |
| | `fecha_cancelacion` | datetime | Nullable | Fecha y hora si el usuario canceló su cupo |
| | `estado` | string | Not Null | Estado (`confirmada`, `cancelada`, `finalizada`) |
| **CONSTANCIA** | `id_constancia` | int | PK | Identificador de la constancia |
| | `id_inscripcion` | int | FK -> `INSCRIPCION` | Inscripción asociada (relación 1 a 1) |
| | `codigo_verificacion` | string | Unique | Código alfanumérico único (ej. `MC-E1-xxxxx`) |
| | `url_pdf` | string | | Endpoint o ruta de descarga bajo demanda (generado dinámicamente) |
| | `fecha_emision` | datetime | Default now | Fecha de expedición del comprobante |
| **IMAGEN_EVENTO** | `id_imagen` | int | PK | Identificador del recurso gráfico |
| | `id_evento` | int | FK -> `EVENTO` | Evento al que pertenece la imagen o afiche |
| | `url` | string | Not Null | Ruta o enlace de la imagen |
| | `formato` | string | | Formato del archivo (`JPG`, `PNG`) |
| | `tamano_mb` | float | | Peso del archivo (máximo 5 MB según RF-014) |
| **NOTIFICACION** | `id_notificacion` | int | PK | Identificador de la notificación |
| | `id_usuario` | int | FK -> `USUARIO` | Usuario destinatario |
| | `id_evento` | int | FK -> `EVENTO` | Evento relacionado |
| | `tipo` | string | | Tipo (`nuevo_evento`, `inscripcion_confirmada`, `cancelacion`) |
| | `canal` | string | | Canal de envío (`plataforma`, `correo`) |
| | `mensaje` | text | Not Null | Contenido del aviso para el estudiante |
| | `leida` | boolean | Default false | Indicador de lectura |
| | `fecha_envio` | datetime | Default now | Fecha y hora en que se originó el aviso |
| **LOG_AUDITORIA** | `id_log` | int | PK | Identificador del registro de auditoría |
| | `id_usuario` | int | FK -> `USUARIO` | Usuario que ejecutó la acción |
| | `accion` | string | Not Null | Acción realizada (`crear_evento`, `inscribirse`, `cancelar`) |
| | `entidad_afectada` | string | Not Null | Nombre de la tabla modificada (`evento`, `inscripcion`) |
| | `id_entidad` | int | Not Null | ID del registro intervenido |
| | `fecha_hora` | datetime | Default now | Marca temporal de la operación |

### 2. Relaciones del Modelo

```mermaid
erDiagram
    INSTITUCION_EDUCATIVA ||--o{ USUARIO : "pertenece"
    INSTITUCION_EDUCATIVA ||--o{ EVENTO : "organiza"
    ROL ||--o{ USUARIO : "asigna"
    USUARIO ||--o{ EVENTO : "crea"
    USUARIO ||--o{ INSCRIPCION : "realiza"
    EVENTO ||--o{ INSCRIPCION : "recibe"
    CATEGORIA ||--o{ EVENTO : "clasifica"
    EVENTO ||--o{ IMAGEN_EVENTO : "tiene"
    INSCRIPCION ||--o| CONSTANCIA : "genera"
    USUARIO ||--o{ NOTIFICACION : "recibe"
    EVENTO ||--o{ NOTIFICACION : "origina"
    USUARIO ||--o{ LOG_AUDITORIA : "registra"
```

- **Institución y Usuarios:** Una IE agrupa a múltiples usuarios; cada usuario pertenece obligatoriamente a una IE.
- **Roles y Usuarios:** Un rol asigna permisos a múltiples usuarios; cada usuario tiene asignado un rol específico.
- **Eventos y Creación:** Un usuario con permisos de administrador/docente crea múltiples eventos; cada evento tiene registrado a su creador.
- **Eventos y Categorías:** Cada evento pertenece exactamente a una categoría temática.
- **Inscripciones y Cupos:** Un estudiante realiza múltiples inscripciones; un evento recibe múltiples inscripciones. La cantidad de inscripciones con estado `confirmada` no puede exceder el `cupo_maximo` del evento.
- **Inscripción y Constancia:** Una inscripción confirmada genera de manera exclusiva a lo sumo una constancia de participación/asistencia.
- **Notificaciones y Auditoría:** Cada acción clave (inscripción, cancelación, publicación) genera una notificación para el usuario y un registro inmutable en el log de auditoría.

### 3. DDL PostgreSQL

El siguiente esquema traduce el modelo anterior a tipos nativos de PostgreSQL. Se usan columnas `IDENTITY` en lugar de `SERIAL`, `TIMESTAMPTZ` para fechas, restricciones `CHECK` para estados y valores positivos, e índices parciales para reglas de negocio.

```sql
CREATE TABLE institucion_educativa (
    id_ie            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre           varchar(150) NOT NULL,
    dominio_correo   varchar(120) NOT NULL UNIQUE,
    direccion        varchar(255)
);

CREATE TABLE rol (
    id_rol        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre        varchar(30) NOT NULL UNIQUE
                  CHECK (nombre IN ('estudiante', 'docente', 'administrador')),
    descripcion   varchar(255)
);

CREATE TABLE usuario (
    id_usuario        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_ie             integer NOT NULL
                      REFERENCES institucion_educativa(id_ie)
                      ON UPDATE CASCADE ON DELETE RESTRICT,
    id_rol            integer NOT NULL
                      REFERENCES rol(id_rol)
                      ON UPDATE CASCADE ON DELETE RESTRICT,
    nombres           varchar(100) NOT NULL,
    apellidos         varchar(100) NOT NULL,
    correo            varchar(150) NOT NULL UNIQUE,
    contrasena_hash   varchar(255) NOT NULL,
    grado_seccion     varchar(20),
    acepta_privacidad boolean NOT NULL DEFAULT false,
    fecha_registro    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categoria (
    id_categoria   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre         varchar(50) NOT NULL UNIQUE,
    descripcion    varchar(255)
);

CREATE TABLE evento (
    id_evento                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_categoria              integer NOT NULL
                              REFERENCES categoria(id_categoria)
                              ON UPDATE CASCADE ON DELETE RESTRICT,
    id_creador                integer NOT NULL
                              REFERENCES usuario(id_usuario)
                              ON UPDATE CASCADE ON DELETE RESTRICT,
    id_ie                     integer NOT NULL
                              REFERENCES institucion_educativa(id_ie)
                              ON UPDATE CASCADE ON DELETE RESTRICT,
    titulo                    varchar(150) NOT NULL,
    descripcion               text NOT NULL,
    lugar                     varchar(150) NOT NULL,
    fecha_inicio              timestamptz NOT NULL,
    fecha_fin                 timestamptz,
    fecha_limite_inscripcion  timestamptz NOT NULL,
    cupo_maximo               integer NOT NULL CHECK (cupo_maximo > 0),
    es_abierto_otras_ie       boolean NOT NULL DEFAULT false,
    es_destacado              boolean NOT NULL DEFAULT false,
    estado                    varchar(20) NOT NULL DEFAULT 'activo'
                              CHECK (estado IN ('activo', 'cerrado', 'finalizado')),
    CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio),
    CHECK (fecha_limite_inscripcion <= fecha_inicio)
);

CREATE TABLE inscripcion (
    id_inscripcion      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario          integer NOT NULL
                        REFERENCES usuario(id_usuario)
                        ON UPDATE CASCADE ON DELETE RESTRICT,
    id_evento           integer NOT NULL
                        REFERENCES evento(id_evento)
                        ON UPDATE CASCADE ON DELETE CASCADE,
    fecha_inscripcion   timestamptz NOT NULL DEFAULT now(),
    fecha_cancelacion   timestamptz,
    estado              varchar(20) NOT NULL DEFAULT 'confirmada'
                        CHECK (estado IN ('confirmada', 'cancelada', 'finalizada')),
    CHECK (fecha_cancelacion IS NULL OR fecha_cancelacion >= fecha_inscripcion)
);

CREATE UNIQUE INDEX uq_inscripcion_confirmada
    ON inscripcion (id_usuario, id_evento)
    WHERE estado = 'confirmada';

CREATE TABLE constancia (
    id_constancia        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_inscripcion       integer NOT NULL UNIQUE
                         REFERENCES inscripcion(id_inscripcion)
                         ON UPDATE CASCADE ON DELETE CASCADE,
    codigo_verificacion  varchar(30) NOT NULL UNIQUE,
    url_pdf              varchar(500),
    fecha_emision        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE imagen_evento (
    id_imagen   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_evento   integer NOT NULL
                REFERENCES evento(id_evento)
                ON UPDATE CASCADE ON DELETE CASCADE,
    url         varchar(500) NOT NULL,
    formato     varchar(10) CHECK (formato IS NULL OR formato IN ('JPG', 'PNG')),
    tamano_mb   numeric(5,2)
                CHECK (tamano_mb IS NULL OR (tamano_mb > 0 AND tamano_mb <= 5))
);

CREATE TABLE notificacion (
    id_notificacion  integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario       integer NOT NULL
                     REFERENCES usuario(id_usuario)
                     ON UPDATE CASCADE ON DELETE CASCADE,
    id_evento        integer
                     REFERENCES evento(id_evento)
                     ON UPDATE CASCADE ON DELETE SET NULL,
    tipo             varchar(30) NOT NULL
                     CHECK (tipo IN ('nuevo_evento', 'inscripcion_confirmada', 'cancelacion')),
    canal            varchar(20) NOT NULL DEFAULT 'plataforma'
                     CHECK (canal IN ('plataforma', 'correo')),
    mensaje          text NOT NULL,
    leida            boolean NOT NULL DEFAULT false,
    fecha_envio      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE log_auditoria (
    id_log            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario        integer NOT NULL
                      REFERENCES usuario(id_usuario)
                      ON UPDATE CASCADE ON DELETE RESTRICT,
    accion            varchar(50) NOT NULL,
    entidad_afectada  varchar(50) NOT NULL,
    id_entidad        integer NOT NULL,
    fecha_hora        timestamptz NOT NULL DEFAULT now()
);

-- Índices para catálogo, cupos y avisos
CREATE INDEX idx_evento_categoria ON evento (id_categoria);
CREATE INDEX idx_evento_fecha_inicio ON evento (fecha_inicio);
CREATE INDEX idx_evento_estado ON evento (estado);
CREATE INDEX idx_evento_destacado ON evento (es_destacado) WHERE es_destacado = true;
CREATE INDEX idx_inscripcion_evento_estado ON inscripcion (id_evento, estado);
CREATE INDEX idx_inscripcion_usuario ON inscripcion (id_usuario);
CREATE INDEX idx_notificacion_usuario_leida ON notificacion (id_usuario, leida);
CREATE INDEX idx_log_auditoria_usuario_fecha ON log_auditoria (id_usuario, fecha_hora DESC);
```

## Decisions

1. **Uso estricto de base de datos relacional:**
   - *Decisión:* Emplear tablas normalizadas con claves foráneas e integridad referencial.
   - *Alternativa descartada:* Base de datos NoSQL documental (difícil control de transacciones concurrentes para cupos finitos).
   - *Razón:* Evita sobreventa de cupos y garantiza consistencia en relaciones entre usuarios, eventos e inscripciones.

2. **Cálculo de cupos en tiempo real:**
   - *Decisión:* El cupo disponible se calcula como `cupo_maximo - COUNT(inscripciones con estado 'confirmada')`.
   - *Razón:* Al cancelar una inscripción, el cupo queda liberado de inmediato sin necesidad de procesos por lotes.

3. **Autenticación escolar simplificada para el MVP:**
   - *Decisión:* Validación de correo institucional con dominio `@mariscal.edu.pe` o ingreso simulado de estudiante/administrador según prototipo.
   - *Razón:* Permite poner en marcha el sistema rápidamente sin depender de integraciones previas con servicios externos de pago.

4. **PostgreSQL como motor relacional:**
   - *Decisión:* Usar PostgreSQL 16 por su soporte de transacciones ACID, `TIMESTAMPTZ`, índices parciales y restricciones `CHECK`.
   - *Alternativa descartada:* MySQL o SQLite. SQLite no soporta bien la concurrencia de escritura para inscripciones simultáneas; MySQL requeriría adaptar tipos y restricciones.
   - *Razón:* El control de cupos y la integridad referencial son requisitos críticos del MVP.

5. **Driver `pg` con SQL versionado en lugar de ORM:**
   - *Decisión:* Conectarse con `pg` y mantener migraciones SQL explícitas.
   - *Alternativa descartada:* Prisma, TypeORM o Sequelize.
   - *Razón:* Menor dependencia, control total de las consultas transaccionales y del plan de índices; el equipo puede auditar el SQL sin capas de generación.

6. **Bloqueo pesimista para el último cupo:**
   - *Decisión:* Bloquear la fila del evento con `SELECT ... FOR UPDATE` dentro de la transacción de inscripción.
   - *Alternativa descartada:* Solo `COUNT` previo sin bloqueo o nivel `SERIALIZABLE` global.
   - *Razón:* Evita sobreventa con mínima contención, limitando el bloqueo a las inscripciones del mismo evento.

7. **Generación de constancias PDF bajo demanda:**
   - *Decisión:* Las constancias se generan al vuelo (en memoria / stream) en el momento en que el usuario solicita la descarga (`GET /api/constancias/:id/pdf` o servicio frontend), en lugar de pre-generar y guardar archivos estáticos en disco o almacenamiento en la nube.
   - *Alternativa descartada:* Almacenar archivos PDF pre-generados en el servidor de archivos o S3 en cada inscripción confirmada.
   - *Razón:* Ahorra espacio de almacenamiento, evita tareas de sincronización de archivos si cambian datos del estudiante y simplifica la infraestructura del MVP sin requerir servicios de almacenamiento externo.

8. **Cierre y bloqueo automático de eventos:**
   - *Decisión:* El cierre del evento por fecha límite o agotamiento de cupos opera de manera automática: tanto en las consultas de catálogo y detalle como en la transacción de inscripción, se evalúa dinámicamente `now() >= fecha_limite_inscripcion` y `cupos_disponibles <= 0`. Cuando se cumple la condición, el backend rechaza de forma automática cualquier intento de inscripción y la interfaz deshabilita el botón mostrando el estado correspondiente sin requerir acción manual del administrador.
   - *Alternativa descartada:* Depender exclusivamente de que el administrador modifique manualmente el estado a 'cerrado'.
   - *Razón:* Garantiza cumplimiento estricto del plazo de inscripción y evita inconsistencias o malentendidos con los estudiantes (RF-003, RF-011).

## Risks / Trade-offs

- **[Riesgo de concurrencia al agotarse el último cupo]:** Si múltiples estudiantes intentan inscribirse simultáneamente al último cupo disponible.
  - *Mitigación:* Validación atómica a nivel de base de datos con verificación previa de cupo disponible antes de registrar la inscripción.
- **[Riesgo de cancelación fuera de fecha]:** Intento de cancelar cuando el evento ya inició o venció la fecha límite.
  - *Mitigación:* Comprobar que `fecha_actual <= fecha_limite_inscripcion` antes de procesar cualquier cancelación.
- **[Riesgo de agotamiento del pool de conexiones]:** Un pico de inscripciones puede consumir todas las conexiones disponibles.
  - *Mitigación:* Limitar `PGPOOL_MAX`, liberar conexiones en `finally`, monitorear conexiones activas y usar timeouts de conexión.
- **[Riesgo de migración fallida o con bloqueo de tablas]:** Los cambios de esquema en caliente pueden afectar la disponibilidad.
  - *Mitigación:* Migraciones aditivas, respaldo previo y ventana de mantenimiento fuera del horario escolar.
- **[Riesgo de exposición de credenciales]:** Inclusión accidental de `DATABASE_URL` en el repositorio.
  - *Mitigación:* `.env` en `.gitignore`, `.env.example` sin secretos y rotación de credenciales.

## Plan de Migración

1. Crear la base de datos y el usuario de aplicación con privilegios mínimos.
2. Configurar `DATABASE_URL` y las variables del pool en el entorno de desarrollo.
3. Ejecutar las migraciones en orden y cargar los seeds iniciales.
4. Verificar la conexión con `SELECT 1` y revisar tablas e índices con `\dt` y `EXPLAIN`.
5. Desplegar el backend y ejecutar una prueba de inscripción concurrente al último cupo.
6. **Rollback:** ejecutar las migraciones `down` en orden inverso o restaurar el respaldo previo si la migración falla.
