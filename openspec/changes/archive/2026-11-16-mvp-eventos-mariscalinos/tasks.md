# Tasks

## 1. Configuración de PostgreSQL y Modelo de Datos

- [x] 1.1 Crear la base de datos `eventos_mariscalinos` y el usuario de aplicación con privilegios mínimos, y verificar la conexión con `psql` usando la cadena `DATABASE_URL`.
- [x] 1.2 Configurar `DATABASE_URL`, `DATABASE_SSL` y `PGPOOL_MAX` en `.env` (ignorado por Git), documentar `.env.example` sin credenciales y verificar que el backend conecte sin valores hardcodeados.
- [x] 1.3 Configurar el pool de conexiones `pg` (máximo, timeout de inactividad y de conexión) y verificar la reconexión ante una caída simulada de PostgreSQL.
- [x] 1.4 Crear la migración inicial de `institucion_educativa` y `rol`, y verificar su creación y reversión (`up`/`down`).
- [x] 1.5 Crear la tabla `usuario` con claves foráneas a IE y ROL, y verificar que rechace correos duplicados y valide campos obligatorios.
- [x] 1.6 Crear las tablas `categoria` y `evento` con restricciones de fechas, cupo positivo y estados válidos, y verificar la integridad referencial.
- [x] 1.7 Crear las tablas `inscripcion` y `constancia` con relación 1 a 1 y el índice único parcial de inscripción confirmada, y verificar que impida duplicados.
- [x] 1.8 Crear las tablas `notificacion` y `log_auditoria`, y verificar el registro de acciones con fecha y hora.
- [x] 1.9 Crear los índices de consulta (categoría, fecha, estado, destacados, inscripciones y notificaciones) y verificar los planes con `EXPLAIN`.
- [x] 1.10 Cargar datos iniciales de prueba (Colegio Mariscal Cáceres, roles, categorías estándar y eventos del prototipo) mediante seeds y verificar la consulta de datos.
- [x] 1.11 Implementar la transacción de inscripción con bloqueo de fila del evento (`SELECT ... FOR UPDATE`) y verificar que dos solicitudes simultáneas al último cupo solo confirmen una.
- [x] 1.12 Configurar el respaldo diario con `pg_dump` y verificar la restauración en una base de datos de prueba.

## 2. Autenticación y Control de Roles (RF-001, RF-010)

- [x] 2.1 Implementar la validación de acceso con cuentas institucionales `@mariscal.edu.pe` y verificar el inicio de sesión exitoso.
- [x] 2.2 Implementar el registro para estudiantes de otras instituciones en eventos con bandera `es_abierto_otras_ie` y verificar la validación de acceso.
- [x] 2.3 Implementar el selector y control de permisos de roles (Estudiante y Administrador/Docente) y verificar que los estudiantes no accedan a formularios administrativos.

## 3. Gestión Administrativa de Eventos (RF-002, RF-003, RF-004)

- [x] 3.1 Construir el formulario de creación de eventos con título, categoría, lugar, fecha, hora, fecha límite y cupo, y verificar que un administrador pueda guardar un nuevo evento.
- [x] 3.2 Implementar la validación para asegurar que la fecha límite de inscripción sea igual o anterior a la fecha del evento y verificar el mensaje de error si no se cumple.
- [x] 3.3 Implementar la edición de eventos existentes y verificar que las modificaciones en título, lugar o cupos se guarden correctamente.
- [x] 3.4 Implementar la eliminación de eventos y verificar que el evento se retire del catálogo y de la lista visible.

## 4. Portada y Catálogo con Búsqueda y Filtros (RF-008, RF-015)

- [x] 4.1 Diseñar la portada principal con el banner del Colegio Mariscal Cáceres y las estadísticas de eventos, y verificar su visualización en pantallas móviles y escritorio.
- [x] 4.2 Construir la cuadrícula del catálogo de eventos con tarjetas que muestren categoría, título, fecha y lugar, y verificar la correcta renderización visual.
- [x] 4.3 Implementar la barra de búsqueda por nombre de evento y verificar que filtre las tarjetas en tiempo real.
- [x] 4.4 Implementar los botones de filtro por categoría (Cultura, Deporte, Arte, Ciencia, Académico) y verificar que actualicen la lista de eventos.
- [x] 4.5 Implementar los filtros por fecha (este mes, próximo mes) y estado (inscripción abierta, cupos agotados), y verificar su funcionamiento combinado con la búsqueda.

## 5. Control de Cupos e Inscripción en Tiempo Real (RF-007, RF-011)

- [x] 5.1 Implementar la ventana modal de detalles del evento con información completa y verificar su apertura al hacer clic en "Ver detalles".
- [x] 5.2 Implementar el cálculo y la barra visual de cupos ocupados versus cupo total, y verificar que el porcentaje se muestre con precisión.
- [x] 5.3 Implementar el botón de inscripción directa para estudiantes y verificar la creación del registro en la tabla `INSCRIPCION`.
- [x] 5.4 Implementar el bloqueo automático cuando los inscritos alcancen el cupo máximo y verificar que el botón cambie a "Sin cupos".
- [x] 5.5 Implementar la validación y el cierre automático de inscripciones al vencer la fecha límite, bloqueando inscripciones extemporáneas y reflejando el estado "Inscripción cerrada".
- [x] 5.6 Implementar la cancelación de inscripción previa a la fecha límite y verificar que el cupo se libere inmediatamente para otros estudiantes.

## 6. Perfil, Constancias y Notificaciones (RF-005, RF-009, RF-013)

- [x] 6.1 Construir el panel de perfil del estudiante mostrando datos personales y grado/sección, y verificar su correcta visualización.
- [x] 6.2 Implementar la sección "Mis inscripciones" con pestañas para activas y canceladas, y verificar que los estados correspondan al usuario activo.
- [x] 6.3 Implementar la generación de constancia de inscripción en PDF bajo demanda (en memoria/stream sin almacenamiento estático en disco) con código verificador único (ej. `MC-E1-xxxxx`) y descarga directa.
- [x] 6.4 Implementar el panel de notificaciones dentro de la plataforma con indicador de avisos no leídos y verificar la llegada del aviso tras confirmar o cancelar una inscripción.

## 7. Verificación Integral del MVP Escolar

- [x] 7.1 Realizar prueba de extremo a extremo del flujo del estudiante (explorar -> filtrar -> inscribirse -> descargar constancia) y verificar la generación del comprobante.
- [x] 7.2 Realizar prueba de extremo a extremo del flujo administrativo (publicar evento -> editar fecha límite -> verificar cupos en catálogo -> eliminar evento) y verificar la persistencia.
- [x] 7.3 Comprobar la usabilidad responsive en dispositivos móviles y navegadores principales (Chrome, Edge, Firefox, Safari) y verificar que no existan desbordes visuales.
