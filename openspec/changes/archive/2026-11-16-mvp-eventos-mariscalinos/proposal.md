# Proposal

## Why

Los estudiantes del Colegio Mariscal Cáceres no cuentan con un medio digital centralizado para enterarse de los eventos escolares ni para inscribirse de forma oportuna. La coordinación manual provoca desorganización, cupos mal gestionados y malentendidos con las fechas límite. Eventos Mariscalinos resuelve este problema al ofrecer una plataforma web accesible donde los alumnos pueden explorar actividades del colegio, reservar su cupo virtualmente y obtener su constancia al instante.

## What Changes

Se implementará la solución inicial correspondiente al Producto Mínimo Viable (MVP):

### Qué incluye el MVP:
- **Autenticación y roles (RF-001, RF-010):** Inicio de sesión y registro de estudiantes mediante cuenta de la institución educativa (`mariscal.edu.pe`) y opción para estudiantes de otras instituciones en eventos abiertos. Roles diferenciados de Estudiante y Administrador/Docente.
- **Página de inicio y catálogo (RF-008, RF-015):** Portada con eventos destacados y próximos; catálogo interactivo con búsqueda por nombre y filtros por categoría (Cultura, Deporte, Arte, Ciencia, Académico), fecha y disponibilidad.
- **Detalle de evento y fechas límite (RF-002, RF-003):** Ficha informativa con datos precisos (título, descripción, fecha, hora, lugar) y fecha límite estricta de inscripción con cierre y bloqueo automático al expirar el plazo.
- **Control de cupos e inscripción (RF-007, RF-011):** Visualización de cupos disponibles y ocupados en tiempo real; bloqueo automático al agotarse y cancelación de inscripción con liberación inmediata de cupo antes de la fecha límite.
- **Gestión administrativa (RF-004):** Formulario para que administradores o docentes autorizados puedan crear, editar y eliminar eventos.
- **Perfil de estudiante y constancia (RF-009, RF-013):** Panel de usuario con historial de inscripciones (activas y canceladas) y generación de constancia bajo demanda en PDF al momento de la descarga, con código de verificación único.
- **Notificaciones básicas (RF-005):** Avisos en plataforma sobre publicación de eventos y confirmación o cancelación de vacante.

### Qué NO incluye el MVP (Fuera de alcance):
- **RF-006:** Reportes estadísticos globales e historial extendido de inscritos para archivo escolar (previsto para fases posteriores).
- **RF-012:** Exportación de listas de inscritos en archivos Excel o CSV.
- **RF-014:** Subida de imágenes o afiches pesados (mayores a 5 MB); en el MVP se utilizarán estilos visuales e ilustraciones vectoriales por categoría como en el prototipo.
- Pasarelas de pago o cobro electrónico (los eventos del colegio no requieren pago en esta etapa).
- Integración externa con servicios de mensajería SMS o proveedores de correo de pago.

## Capabilities

### New Capabilities
- `eventos-escolares`: Gestión integral de eventos mariscalinos, navegación del catálogo, control de cupos en tiempo real, inscripciones y emisión de constancias para la comunidad estudiantil.

### Modified Capabilities
- *(Ninguna; se trata del primer conjunto de especificaciones del proyecto).*

## Impact

- **Nuevos módulos:** Estructura completa de frontend y servicios de backend para el MVP escolar.
- **Base de datos:** PostgreSQL 16 como motor relacional; creación de las 10 tablas, relaciones, restricciones e índices del Modelo Entidad-Relación oficial mediante migraciones SQL versionadas.
- **Configuración:** Conexión centralizada en la variable de entorno `DATABASE_URL`, con `DATABASE_SSL` y `PGPOOL_MAX` opcionales; las credenciales no se versionan en el repositorio.
- **Dependencias:** Tecnologías gratuitas y de código abierto (React, Node.js, PostgreSQL, driver `pg` y runner de migraciones SQL).
- **Compatibilidad:** Interfaz web adaptada para celulares, tablets y computadoras (navegadores Chrome, Firefox, Edge y Safari).
