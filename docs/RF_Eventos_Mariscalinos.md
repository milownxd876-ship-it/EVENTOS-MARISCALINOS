# Levantamiento de Requisitos Funcionales y No Funcionales
## Proyecto: Eventos Mariscalinos

---

## 1. Información General del Proyecto

| Campo | Detalle |
|---|---|
| **Nombre del Proyecto** | Eventos Mariscalinos |
| **Responsable del Proyecto** | Milown Jakov Cahuana Huisa |
| **Fecha de Inicio** | 26/09/2026 |
| **Fecha de Finalización (estimada)** | 28/02/2027 |
| **Descripción Breve** | Una página web grande donde se puedan explorar los grandes eventos del Colegio Mariscal Cáceres y los mismos estudiantes puedan inscribirse virtualmente. |

---

## 2. Objetivos del Proyecto

**Objetivo General:** Que los estudiantes del Colegio Mariscal Cáceres puedan inscribirse virtualmente a eventos mediante un sitio web.

**Objetivos Específicos:**
1. Facilitar la inscripción a eventos.
2. Brindar información de cada evento.
3. Mantener a los estudiantes al tanto de lo que ocurre en el Colegio MC.

---

## 3. Requisitos Funcionales

Los requisitos funcionales describen las funcionalidades específicas que el sistema debe cumplir.

| ID | Descripción | Responsable | Prioridad (MoSCoW) | Notas Adicionales |
|---|---|---|---|---|
| RF-001 | El sistema debe registrar al estudiante con la cuenta de la IE. | Milown Jakov Cahuana Huisa | Must have | Registrar a estudiantes de otras IE en eventos abiertos. |
| RF-002 | El sistema debe tener información precisa de los eventos. | Milown Jakov Cahuana Huisa | Should have | No debe tener errores ortográficos. |
| RF-003 | El sistema debe establecer la fecha límite para la inscripción de eventos. | Milown Jakov Cahuana Huisa | Must have | Evitar malentendidos en cada fecha límite. |
| RF-004 | El sistema debe permitir a los administradores crear, editar y eliminar eventos. | Milown Jakov Cahuana Huisa | Must have | Solo usuarios con rol de administrador o docente autorizado. |
| RF-005 | El sistema debe enviar notificaciones a los estudiantes cuando se publique un nuevo evento o se acerque la fecha límite. | Milown Jakov Cahuana Huisa | Should have | Notificaciones por correo electrónico o dentro de la plataforma. |
| RF-006 | El sistema debe mostrar un historial de eventos pasados y la lista de inscritos en cada uno. | Milown Jakov Cahuana Huisa | Could have | Útil para reportes y estadísticas del colegio. |
| RF-007 | El sistema debe permitir a los estudiantes cancelar su inscripción a un evento antes de la fecha límite. | Milown Jakov Cahuana Huisa | Should have | Liberar cupo automáticamente al cancelar. |
| RF-008 | El sistema debe mostrar un catálogo de eventos disponibles con filtros por categoría, fecha y estado. | Milown Jakov Cahuana Huisa | Must have | Incluir barra de búsqueda por nombre del evento. |
| RF-009 | El sistema debe generar una constancia o comprobante de inscripción descargable en PDF. | Milown Jakov Cahuana Huisa | Could have | Incluir nombre del estudiante, evento y fecha de inscripción. |
| RF-010 | El sistema debe permitir asignar roles de usuario: estudiante, docente y administrador. | Milown Jakov Cahuana Huisa | Must have | Cada rol con permisos diferenciados de acceso y gestión. |
| RF-011 | El sistema debe mostrar el número de cupos disponibles y ocupados en tiempo real para cada evento. | Milown Jakov Cahuana Huisa | Should have | Bloquear inscripción automáticamente cuando se agoten los cupos. |
| RF-012 | El sistema debe permitir a los administradores exportar la lista de inscritos por evento en formato Excel o CSV. | Milown Jakov Cahuana Huisa | Should have | Facilitar el control de asistencia el día del evento. |
| RF-013 | El sistema debe mostrar un panel de perfil del estudiante con sus inscripciones activas y pasadas. | Milown Jakov Cahuana Huisa | Must have | Incluir estado de cada inscripción (confirmada, cancelada, finalizada). |
| RF-014 | El sistema debe permitir adjuntar imágenes o afiches promocionales a cada evento. | Milown Jakov Cahuana Huisa | Could have | Formatos permitidos: JPG, PNG; tamaño máximo 5 MB. |
| RF-015 | El sistema debe incluir una página de inicio con los eventos destacados y próximos del colegio. | Milown Jakov Cahuana Huisa | Must have | Diseño visual atractivo con cuenta regresiva para eventos próximos. |

---

## 4. Requisitos No Funcionales

Los requisitos no funcionales especifican las características de calidad del sistema, como rendimiento, seguridad, usabilidad, etc.

| ID | Descripción | Categoría | Prioridad (MoSCoW) | Notas Adicionales |
|---|---|---|---|---|
| RNF-001 | Las actualizaciones de cada evento deben estar al margen de cómo se organiza el colegio. | Rendimiento | M | Se deben hacer lo antes posible. |
| RNF-002 | Los datos de los estudiantes pueden ser seguros y privados si el estudiante lo permite. | Seguridad | C | |
| RNF-003 | El soporte debe ser acorde a la cantidad específica de participación disponible. | Rendimiento | S | |
| RNF-004 | El sistema debe funcionar correctamente en Chrome, Firefox, Edge y Safari en sus últimas versiones. La interfaz debe ser intuitiva y fácil de usar para estudiantes de secundaria sin capacitación previa. | Usabilidad | M | Diseño responsive para celulares y tablets. |
| RNF-005 | El sistema debe cargar las páginas principales en menos de 3 segundos con conexión estándar. | Rendimiento | S | Optimizar imágenes y recursos estáticos. |
| RNF-006 | El sistema debe estar disponible al menos el 99% del tiempo durante el horario escolar (7am - 5pm). | Disponibilidad | M | Mantenimientos programados fuera del horario escolar. |
| RNF-007 | Las contraseñas deben almacenarse cifradas y las sesiones deben expirar tras 30 minutos de inactividad. | Seguridad | M | Cumplir buenas prácticas de protección de datos de menores. |
| RNF-008 | El sistema debe soportar al menos 500 usuarios concurrentes sin degradación de rendimiento. | Escalabilidad | C | Considerar el pico de inscripciones antes de eventos grandes. |
| RNF-009 | El sistema debe realizar copias de seguridad automáticas de la base de datos al menos una vez al día. | Fiabilidad | M | Almacenar backups por mínimo 30 días. |
| RNF-010 | El código fuente debe seguir buenas prácticas de desarrollo y estar documentado para facilitar el mantenimiento futuro. | Mantenibilidad | S | Usar control de versiones (Git) y documentar la API. |
| RNF-011 | El sistema debe cumplir con estándares de accesibilidad web WCAG 2.1 nivel A como mínimo. | Accesibilidad | C | Contraste adecuado, textos alternativos en imágenes, navegación por teclado. |
| RNF-012 | El sistema debe utilizar protocolo HTTPS para todas las comunicaciones entre cliente y servidor. | Seguridad | M | Certificado SSL obligatorio en producción. |
| RNF-013 | El sistema debe estar desarrollado con tecnologías de código abierto para reducir costos de licencia. | Restricción tecnológica | M | Priorizar frameworks como React, Node.js o similares. |
| RNF-014 | El sistema debe registrar un log de auditoría con las acciones principales de los usuarios (inscripciones, cancelaciones, cambios de evento). | Trazabilidad | S | Útil para resolver reclamos o inconsistencias. |
| RNF-015 | El sistema debe permitir agregar nuevos módulos o funcionalidades sin afectar las existentes. | Escalabilidad | C | Arquitectura modular para crecimiento a futuro. |

> **Leyenda MoSCoW:** M = Must have · S = Should have · C = Could have · W = Won't have

---

## 5. Restricciones del Proyecto

- **Restricciones Técnicas:** La página solo recibe cuentas de la IE, a menos que sea un evento abierto a otras IE.
- **Restricciones de Tiempo:** El proyecto debe completarse antes del inicio del próximo año escolar (marzo 2027) para estar operativo en la primera semana de clases.
- **Restricciones de Presupuesto:** Se cuenta con recursos limitados; se priorizará el uso de tecnologías gratuitas o de código abierto (hosting gratuito o de bajo costo).

---

## 6. Suposiciones

_Pendiente de completar._

---

## 7. Aprobaciones

| Nombre | Rol | Firma | Fecha |
|---|---|---|---|
| | | | |
| | | | |

---

## 8. Notas Adicionales

Esta plantilla puede ser adaptada según las necesidades específicas del proyecto.

### Modelo Entidad-Relación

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

    INSTITUCION_EDUCATIVA {
        int id_ie PK
        string nombre
        string dominio_correo
        string direccion
    }
    ROL {
        int id_rol PK
        string nombre
        string descripcion
    }
    USUARIO {
        int id_usuario PK
        int id_ie FK
        int id_rol FK
        string nombres
        string apellidos
        string correo
        string contrasena_hash
        string grado_seccion
        boolean acepta_privacidad
        datetime fecha_registro
    }
    CATEGORIA {
        int id_categoria PK
        string nombre
        string descripcion
    }
    EVENTO {
        int id_evento PK
        int id_categoria FK
        int id_creador FK
        int id_ie FK
        string titulo
        text descripcion
        string lugar
        datetime fecha_inicio
        datetime fecha_fin
        datetime fecha_limite_inscripcion
        int cupo_maximo
        boolean es_abierto_otras_ie
        boolean es_destacado
        string estado
    }
    INSCRIPCION {
        int id_inscripcion PK
        int id_usuario FK
        int id_evento FK
        datetime fecha_inscripcion
        datetime fecha_cancelacion
        string estado
    }
    CONSTANCIA {
        int id_constancia PK
        int id_inscripcion FK
        string codigo_verificacion
        string url_pdf
        datetime fecha_emision
    }
    IMAGEN_EVENTO {
        int id_imagen PK
        int id_evento FK
        string url
        string formato
        float tamano_mb
    }
    NOTIFICACION {
        int id_notificacion PK
        int id_usuario FK
        int id_evento FK
        string tipo
        string canal
        text mensaje
        boolean leida
        datetime fecha_envio
    }
    LOG_AUDITORIA {
        int id_log PK
        int id_usuario FK
        string accion
        string entidad_afectada
        int id_entidad
        datetime fecha_hora
    }
```
