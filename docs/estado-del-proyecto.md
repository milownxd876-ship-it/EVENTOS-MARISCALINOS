# Estado del Proyecto: Conexión y Esquema de Base de Datos (PostgreSQL)

Este documento detalla la infraestructura de base de datos del proyecto **Eventos Mariscalinos**, incluyendo el método y archivos de conexión a PostgreSQL, el sistema de migraciones y el diccionario de datos completo con todas las tablas, columnas, tipos de datos, restricciones y relaciones.

---

## 1. Conexión a PostgreSQL

### 1.1. Variables de Entorno y Configuración
La configuración de conexión se define mediante variables de entorno leídas a través de la librería `dotenv`. El archivo de plantilla base se encuentra en:
- **Ruta de plantilla:** [`.env.example`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/.env.example)
- **Ruta esperada en ejecución:** `.env` (en la raíz del proyecto)

Las variables clave para la base de datos son:

| Variable | Descripción | Valor por Defecto / Ejemplo |
|---|---|---|
| `DATABASE_URL` | Cadena de conexión URI completa de PostgreSQL | `postgresql://eventos_user:eventos_password@localhost:5432/eventos_mariscalinos` |
| `DATABASE_SSL` | Control de SSL para conexiones remotas | `false` (o `true` / `1` para `{ rejectUnauthorized: false }`) |
| `PGPOOL_MAX` | Número máximo de conexiones simultáneas en el pool | `10` |

### 1.2. Archivo de Conexión del Servidor
El cliente y la gestión del pool de conexiones residen en:
- **Ruta del archivo:** [`server/db.js`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/server/db.js)

**Características de la conexión:**
- Utiliza la clase `Pool` de la librería [`pg` (node-postgres)](https://node-postgres.com/).
- Carga automática de variables con `import 'dotenv/config'`.
- Configuración de timeouts: `idleTimeoutMillis: 30000` (30s) y `connectionTimeoutMillis: 5000` (5s).
- Detección automática de SSL basada en `DATABASE_SSL` o si la URL incluye `sslmode=require`.
- Manejador de eventos de error global en el pool (`pool.on('error', ...)`).
- Funciones auxiliares exportadas:
  - `query(text, params)`: Ejecuta una consulta individual en el pool.
  - `withTransaction(fn)`: Ejecuta una función dentro de una transacción (`BEGIN`, `COMMIT`, `ROLLBACK`) adquiriendo y liberando un cliente dedicado.
  - `checkHealth()`: Verifica conectividad (`SELECT 1 AS ok`).
  - `closePool()`: Cierre ordenado del pool.

### 1.3. Servidor PostgreSQL Embebido para Desarrollo Local
Para facilitar el entorno local sin requerir un servicio externo instalado previamente, el proyecto incluye un script en:
- **Ruta:** [`scripts/start-db.js`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/scripts/start-db.js)
- Utiliza la biblioteca `embedded-postgres` almacenando los datos en `./data/db`.
- Se inicia mediante el comando: `npm run db:start`.

---

## 2. Ubicación del Esquema y Sistema de Migraciones

### 2.1. Directorio de Migraciones
Todas las definiciones DDL (esquema) y sus reversiones se encuentran en:
- **Ruta del directorio:** [`db/migrations/`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/db/migrations/)

El proyecto maneja migraciones incrementales versionadas con pares de archivos `.up.sql` (aplicar cambios) y `.down.sql` (revertir cambios):

| Versión | Archivo UP | Archivo DOWN | Descripción |
|---|---|---|---|
| `001` | [`001_institucion_rol.up.sql`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/db/migrations/001_institucion_rol.up.sql) | `001_institucion_rol.down.sql` | Tablas `institucion_educativa` y `rol` |
| `002` | [`002_usuario.up.sql`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/db/migrations/002_usuario.up.sql) | `002_usuario.down.sql` | Tabla `usuario` y claves foráneas |
| `003` | [`003_categoria_evento.up.sql`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/db/migrations/003_categoria_evento.up.sql) | `003_categoria_evento.down.sql` | Tablas `categoria` y `evento` con restricciones de negocio |
| `004` | [`004_inscripcion_constancia.up.sql`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/db/migrations/004_inscripcion_constancia.up.sql) | `004_inscripcion_constancia.down.sql` | Tablas `inscripcion`, `constancia` e índice condicional único |
| `005` | [`005_notificacion_auditoria_imagen.up.sql`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/db/migrations/005_notificacion_auditoria_imagen.up.sql) | `005_notificacion_auditoria_imagen.down.sql` | Tablas `imagen_evento`, `notificacion` y `log_auditoria` |
| `006` | [`006_indices.up.sql`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/db/migrations/006_indices.up.sql) | `006_indices.down.sql` | Índices de rendimiento y optimización de búsquedas |

### 2.2. Semillas de Datos (Seeds)
- **Ruta:** [`db/seeds/001_seed.sql`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/db/seeds/001_seed.sql)
- Inserta datos iniciales de instituciones educativas, roles (`estudiante`, `docente`, `administrador`), categorías iniciales y usuarios semilla.
- Script de ejecución: [`scripts/seed.js`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/scripts/seed.js) (`npm run db:seed`).

### 2.3. Ejecutor de Migraciones y Control de Versiones
- **Script:** [`scripts/migrate.js`](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/scripts/migrate.js)
- **Tabla de control:** `schema_migrations` (creada automáticamente si no existe):
  - `version varchar(50) PRIMARY KEY`
  - `applied_at timestamptz NOT NULL DEFAULT now()`
- Comandos disponibles en `package.json`:
  - `npm run db:migrate` -> Aplica todas las migraciones pendientes en orden numérico ascendente.
  - `npm run db:rollback` -> Revierte la migración en orden inverso descendente.
  - `npm run verify` -> Valida la presencia de las 10 tablas del MVP en el catálogo `information_schema.tables`.

---

## 3. Resumen Tabular del Esquema de Datos

### 3.1. Listado General de Tablas del Modelo

| # | Tabla | Propósito | Migración Origen |
|---|---|---|---|
| 1 | `institucion_educativa` | Registra los colegios participantes y sus dominios de correo permitidos | `001` |
| 2 | `rol` | Catálogo de roles del sistema (`estudiante`, `docente`, `administrador`) | `001` |
| 3 | `usuario` | Cuentas de usuarios con autenticación, institución y rol asignado | `002` |
| 4 | `categoria` | Clasificación temática de los eventos (deportes, cultura, etc.) | `003` |
| 5 | `evento` | Publicaciones de eventos escolares con fechas, límites y aforo | `003` |
| 6 | `inscripcion` | Registro de postulación/inscripción de usuarios a eventos específicos | `004` |
| 7 | `constancia` | Emisión de certificados digitales de participación en PDF | `004` |
| 8 | `imagen_evento` | Afiches y recursos visuales promocionales adjuntos a cada evento | `005` |
| 9 | `notificacion` | Alertas del sistema y recordatorios enviadas a los usuarios | `005` |
| 10 | `log_auditoria` | Pistas de auditoría y trazabilidad de acciones operativas clave | `005` |
| 11 | `schema_migrations` | Tabla técnica interna para el control de versiones de migraciones | `scripts/migrate.js` |

---

### 3.2. Estructura Detallada por Tabla (Columnas, Tipos y Restricciones)

#### 1. Tabla: `institucion_educativa`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_ie` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único de la I.E. |
| `nombre` | `varchar(150)` | NO | — | Nombre oficial de la institución educativa |
| `dominio_correo` | `varchar(120)` | NO | `UNIQUE` | Dominio institucional para validación de correos |
| `direccion` | `varchar(255)` | SÍ | — | Dirección física del colegio |

#### 2. Tabla: `rol`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_rol` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único del rol |
| `nombre` | `varchar(30)` | NO | `UNIQUE`, `CHECK (nombre IN ('estudiante', 'docente', 'administrador'))` | Nombre del rol permitido en el sistema |
| `descripcion` | `varchar(255)` | SÍ | — | Descripción o alcance de los permisos |

#### 3. Tabla: `usuario`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_usuario` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único del usuario |
| `id_ie` | `integer` | NO | `FOREIGN KEY` -> `institucion_educativa(id_ie)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Institución educativa de pertenencia |
| `id_rol` | `integer` | NO | `FOREIGN KEY` -> `rol(id_rol)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Rol asignado al usuario |
| `nombres` | `varchar(100)` | NO | — | Nombres del usuario |
| `apellidos` | `varchar(100)` | NO | — | Apellidos del usuario |
| `correo` | `varchar(150)` | NO | `UNIQUE` | Correo electrónico de acceso |
| `contrasena_hash` | `varchar(255)` | NO | — | Hash seguro de la contraseña |
| `grado_seccion` | `varchar(20)` | SÍ | — | Grado y sección escolar (para estudiantes) |
| `acepta_privacidad` | `boolean` | NO | `DEFAULT false` | Consentimiento de términos y privacidad |
| `fecha_registro` | `timestamptz` | NO | `DEFAULT now()` | Fecha y hora de alta en el sistema |

#### 4. Tabla: `categoria`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_categoria` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único de categoría |
| `nombre` | `varchar(50)` | NO | `UNIQUE` | Nombre de la categoría (Académico, etc.) |
| `descripcion` | `varchar(255)` | SÍ | — | Detalle descriptivo de la categoría |

#### 5. Tabla: `evento`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_evento` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único del evento |
| `id_categoria` | `integer` | NO | `FOREIGN KEY` -> `categoria(id_categoria)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Categoría temático-organizativa |
| `id_creador` | `integer` | NO | `FOREIGN KEY` -> `usuario(id_usuario)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Docente/admin que dio de alta el evento |
| `id_ie` | `integer` | NO | `FOREIGN KEY` -> `institucion_educativa(id_ie)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Institución sede/anfitriona |
| `titulo` | `varchar(150)` | NO | — | Título del evento |
| `descripcion` | `text` | NO | — | Descripción detallada |
| `lugar` | `varchar(150)` | NO | — | Ubicación física o virtual del evento |
| `fecha_inicio` | `timestamptz` | NO | — | Fecha y hora de inicio |
| `fecha_fin` | `timestamptz` | SÍ | — | Fecha y hora de culminación |
| `fecha_limite_inscripcion` | `timestamptz` | NO | — | Fecha límite máxima para registrarse |
| `cupo_maximo` | `integer` | NO | `CHECK (cupo_maximo > 0)` | Capacidad máxima de participantes permitidos |
| `es_abierto_otras_ie` | `boolean` | NO | `DEFAULT false` | Permite inscripción de alumnos externos si es true |
| `es_destacado` | `boolean` | NO | `DEFAULT false` | Si se destaca en la portada principal |
| `estado` | `varchar(20)` | NO | `DEFAULT 'activo'`, `CHECK (estado IN ('activo', 'cerrado', 'finalizado'))` | Estado operativo del evento |

*Restricciones adicionales a nivel de tabla `evento`:*
- `CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio)`
- `CHECK (fecha_limite_inscripcion <= fecha_inicio)`

#### 6. Tabla: `inscripcion`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_inscripcion` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único de la inscripción |
| `id_usuario` | `integer` | NO | `FOREIGN KEY` -> `usuario(id_usuario)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Estudiante/usuario inscrito |
| `id_evento` | `integer` | NO | `FOREIGN KEY` -> `evento(id_evento)` (`ON UPDATE CASCADE ON DELETE CASCADE`) | Evento asociado |
| `fecha_inscripcion` | `timestamptz` | NO | `DEFAULT now()` | Marca temporal de inscripción |
| `fecha_cancelacion` | `timestamptz` | SÍ | — | Marca temporal si fue cancelada |
| `estado` | `varchar(20)` | NO | `DEFAULT 'confirmada'`, `CHECK (estado IN ('confirmada', 'cancelada', 'finalizada'))` | Estado de la inscripción |

*Restricciones e índices condicionales de `inscripcion`:*
- `CHECK (fecha_cancelacion IS NULL OR fecha_cancelacion >= fecha_inscripcion)`
- `UNIQUE INDEX uq_inscripcion_confirmada ON inscripcion (id_usuario, id_evento) WHERE estado = 'confirmada'` (evita doble inscripción activa de un mismo estudiante en un mismo evento).

#### 7. Tabla: `constancia`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_constancia` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único del comprobante |
| `id_inscripcion` | `integer` | NO | `UNIQUE`, `FOREIGN KEY` -> `inscripcion(id_inscripcion)` (`ON UPDATE CASCADE ON DELETE CASCADE`) | Relación 1 a 1 estricta con la inscripción |
| `codigo_verificacion` | `varchar(30)` | NO | `UNIQUE` | Código alfanumérico para validación pública |
| `url_pdf` | `varchar(500)` | SÍ | — | Ruta o URL al documento PDF generado |
| `fecha_emision` | `timestamptz` | NO | `DEFAULT now()` | Fecha de expedición del documento |

#### 8. Tabla: `imagen_evento`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_imagen` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único de la imagen |
| `id_evento` | `integer` | NO | `FOREIGN KEY` -> `evento(id_evento)` (`ON UPDATE CASCADE ON DELETE CASCADE`) | Evento al que pertenece la imagen |
| `url` | `varchar(500)` | NO | — | Ruta o URL de acceso al archivo de imagen |
| `formato` | `varchar(10)` | SÍ | `CHECK (formato IS NULL OR formato IN ('JPG', 'PNG'))` | Formato admitido de la imagen |
| `tamano_mb` | `numeric(5,2)` | SÍ | `CHECK (tamano_mb IS NULL OR (tamano_mb > 0 AND tamano_mb <= 5))` | Tamaño máximo limitado a 5 MB |

#### 9. Tabla: `notificacion`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_notificacion` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador único de la notificación |
| `id_usuario` | `integer` | NO | `FOREIGN KEY` -> `usuario(id_usuario)` (`ON UPDATE CASCADE ON DELETE CASCADE`) | Destinatario del mensaje |
| `id_evento` | `integer` | SÍ | `FOREIGN KEY` -> `evento(id_evento)` (`ON UPDATE CASCADE ON DELETE SET NULL`) | Evento referenciado (opcional) |
| `tipo` | `varchar(30)` | NO | `CHECK (tipo IN ('nuevo_evento', 'inscripcion_confirmada', 'cancelacion'))` | Tipo de evento desencadenante |
| `canal` | `varchar(20)` | NO | `DEFAULT 'plataforma'`, `CHECK (canal IN ('plataforma', 'correo'))` | Canal de entrega |
| `mensaje` | `text` | NO | — | Cuerpo del mensaje o aviso |
| `leida` | `boolean` | NO | `DEFAULT false` | Indicador de lectura |
| `fecha_envio` | `timestamptz` | NO | `DEFAULT now()` | Fecha de emisión |

#### 10. Tabla: `log_auditoria`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `id_log` | `integer` | NO | `PRIMARY KEY`, `GENERATED ALWAYS AS IDENTITY` | Identificador secuencial del log |
| `id_usuario` | `integer` | NO | `FOREIGN KEY` -> `usuario(id_usuario)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Usuario que ejecutó la acción |
| `accion` | `varchar(50)` | NO | — | Acción registrada (ej. crear, modificar, cancelar) |
| `entidad_afectada` | `varchar(50)` | NO | — | Tabla o entidad sobre la que se operó |
| `id_entidad` | `integer` | NO | — | Identificador del registro afectado |
| `fecha_hora` | `timestamptz` | NO | `DEFAULT now()` | Marca temporal exacta de la operación |

#### 11. Tabla de Control Técnico: `schema_migrations`
| Columna | Tipo de Dato | Nulo | Restricciones / Claves | Descripción |
|---|---|---|---|---|
| `version` | `varchar(50)` | NO | `PRIMARY KEY` | Identificador de versión del archivo de migración ejecutado |
| `applied_at` | `timestamptz` | NO | `DEFAULT now()` | Fecha y hora en la que se aplicó la migración |

---

## 4. Matriz de Relaciones entre Tablas (Foreign Keys)

| Tabla Origen | Columna FK | Tabla Destino | Columna PK | Cardinalidad | ON UPDATE | ON DELETE |
|---|---|---|---|---|---|---|
| `usuario` | `id_ie` | `institucion_educativa` | `id_ie` | N : 1 | `CASCADE` | `RESTRICT` |
| `usuario` | `id_rol` | `rol` | `id_rol` | N : 1 | `CASCADE` | `RESTRICT` |
| `evento` | `id_categoria` | `categoria` | `id_categoria` | N : 1 | `CASCADE` | `RESTRICT` |
| `evento` | `id_creador` | `usuario` | `id_usuario` | N : 1 | `CASCADE` | `RESTRICT` |
| `evento` | `id_ie` | `institucion_educativa` | `id_ie` | N : 1 | `CASCADE` | `RESTRICT` |
| `inscripcion` | `id_usuario` | `usuario` | `id_usuario` | N : 1 | `CASCADE` | `RESTRICT` |
| `inscripcion` | `id_evento` | `evento` | `id_evento` | N : 1 | `CASCADE` | `CASCADE` |
| `constancia` | `id_inscripcion` | `inscripcion` | `id_inscripcion` | 1 : 1 (UNIQUE) | `CASCADE` | `CASCADE` |
| `imagen_evento` | `id_evento` | `evento` | `id_evento` | N : 1 | `CASCADE` | `CASCADE` |
| `notificacion` | `id_usuario` | `usuario` | `id_usuario` | N : 1 | `CASCADE` | `CASCADE` |
| `notificacion` | `id_evento` | `evento` | `id_evento` | N : 1 (Nullable) | `CASCADE` | `SET NULL` |
| `log_auditoria` | `id_usuario` | `usuario` | `id_usuario` | N : 1 | `CASCADE` | `RESTRICT` |

---

## 5. Índices Secundarios de Rendimiento (`006_indices.up.sql`)

| Nombre del Índice | Tabla | Columnas Indexadas | Condición / Propósito |
|---|---|---|---|
| `idx_evento_categoria` | `evento` | `id_categoria` | Optimizar filtros del catálogo por categoría |
| `idx_evento_fecha_inicio` | `evento` | `fecha_inicio` | Acelerar listados y ordenamientos cronológicos |
| `idx_evento_estado` | `evento` | `estado` | Búsquedas de eventos activos/cerrados |
| `idx_evento_destacado` | `evento` | `(es_destacado)` | Índice parcial: `WHERE es_destacado = true` para el home |
| `idx_inscripcion_evento_estado` | `inscripcion` | `id_evento, estado` | Consulta y conteo de cupos ocupados/confirmados |
| `idx_inscripcion_usuario` | `inscripcion` | `id_usuario` | Consulta del historial de inscripciones del estudiante |
| `idx_notificacion_usuario_leida` | `notificacion` | `id_usuario, leida` | Listar notificaciones pendientes o no leídas por usuario |
| `idx_log_auditoria_usuario_fecha`| `log_auditoria` | `id_usuario, fecha_hora DESC` | Consultas cronológicas de auditoría por usuario |

---

## 6. Diagrama Entidad-Relación

```mermaid
erDiagram
    institucion_educativa ||--o{ usuario : "pertenece a"
    institucion_educativa ||--o{ evento : "organiza / es sede"
    rol ||--o{ usuario : "asigna permisos"
    categoria ||--o{ evento : "clasifica"
    usuario ||--o{ evento : "crea"
    usuario ||--o{ inscripcion : "se inscribe"
    usuario ||--o{ notificacion : "recibe"
    usuario ||--o{ log_auditoria : "genera accion"
    evento ||--o{ inscripcion : "recibe participantes"
    evento ||--o{ imagen_evento : "posee afiches"
    evento ||--o{ notificacion : "origina (opcional)"
    inscripcion ||--o| constancia : "emite comprobante"

    institucion_educativa {
        int id_ie PK
        string nombre
        string dominio_correo UK
        string direccion
    }

    rol {
        int id_rol PK
        string nombre UK
        string descripcion
    }

    usuario {
        int id_usuario PK
        int id_ie FK
        int id_rol FK
        string nombres
        string apellidos
        string correo UK
        string contrasena_hash
        string grado_seccion
        boolean acepta_privacidad
        timestamptz fecha_registro
    }

    categoria {
        int id_categoria PK
        string nombre UK
        string descripcion
    }

    evento {
        int id_evento PK
        int id_categoria FK
        int id_creador FK
        int id_ie FK
        string titulo
        text descripcion
        string lugar
        timestamptz fecha_inicio
        timestamptz fecha_fin
        timestamptz fecha_limite_inscripcion
        int cupo_maximo
        boolean es_abierto_otras_ie
        boolean es_destacado
        string estado
    }

    inscripcion {
        int id_inscripcion PK
        int id_usuario FK
        int id_evento FK
        timestamptz fecha_inscripcion
        timestamptz fecha_cancelacion
        string estado
    }

    constancia {
        int id_constancia PK
        int id_inscripcion FK, UK
        string codigo_verificacion UK
        string url_pdf
        timestamptz fecha_emision
    }

    imagen_evento {
        int id_imagen PK
        int id_evento FK
        string url
        string formato
        numeric tamano_mb
    }

    notificacion {
        int id_notificacion PK
        int id_usuario FK
        int id_evento FK
        string tipo
        string canal
        text mensaje
        boolean leida
        timestamptz fecha_envio
    }

    log_auditoria {
        int id_log PK
        int id_usuario FK
        string accion
        string entidad_afectada
        int id_entidad
        timestamptz fecha_hora
    }
```

