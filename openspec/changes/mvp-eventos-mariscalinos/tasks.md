# Tasks

## 1. Configuración de PostgreSQL y Modelo de Datos

- [ ] 1.1 Crear la base de datos `eventos_mariscalinos` y el usuario de aplicación con privilegios mínimos, y verificar la conexión con `psql` usando la cadena `DATABASE_URL`.
- [ ] 1.2 Configurar `DATABASE_URL`, `DATABASE_SSL` y `PGPOOL_MAX` en `.env` (ignorado por Git), documentar `.env.example` sin credenciales y verificar que el backend conecte sin valores hardcodeados.
- [ ] 1.3 Configurar el pool de conexiones `pg` (máximo, timeout de inactividad y de conexión) y verificar la reconexión ante una caída simulada de PostgreSQL.
- [ ] 1.4 Crear la migración inicial de `institucion_educativa` y `rol`, y verificar su creación y reversión (`up`/`down`).
- [ ] 1.5 Crear la tabla `usuario` con claves foráneas a IE y ROL, y verificar que rechace correos duplicados y valide campos obligatorios.
- [ ] 1.6 Crear las tablas `categoria` y `evento` con restricciones de fechas, cupo positivo y estados válidos, y verificar la integridad referencial.
- [ ] 1.7 Crear las tablas `inscripcion` y `constancia` con relación 1 a 1 y el índice único parcial de inscripción confirmada, y verificar que impida duplicados.
- [ ] 1.8 Crear las tablas `notificacion` y `log_auditoria`, y verificar el registro de acciones con fecha y hora.
- [ ] 1.9 Crear los índices de consulta (categoría, fecha, estado, destacados, inscripciones y notificaciones) y verificar los planes con `EXPLAIN`.
- [ ] 1.10 Cargar datos iniciales de prueba (Colegio Mariscal Cáceres, roles, categorías estándar y eventos del prototipo) mediante seeds y verificar la consulta de datos.
- [ ] 1.11 Implementar la transacción de inscripción con bloqueo de fila del evento (`SELECT ... FOR UPDATE`) y verificar que dos solicitudes simultáneas al último cupo solo confirmen una.
- [ ] 1.12 Configurar el respaldo diario con `pg_dump` y verificar la restauración en una base de datos de prueba.

## 2. Autenticación y Control de Roles (RF-001, RF-010)

- [ ] 2.1 Implementar la validación de acceso con cuentas institucionales `@mariscal.edu.pe` y verificar el inicio de sesión exitoso.
- [ ] 2.2 Implementar el registro para estudiantes de otras instituciones en eventos con bandera `es_abierto_otras_ie` y verificar la validación de acceso.
- [ ] 2.3 Implementar el selector y control de permisos de roles (Estudiante y Administrador/Docente) y verificar que los estudiantes no accedan a formularios administrativos.

## 3. Gestión Administrativa de Eventos (RF-002, RF-003, RF-004)

- [ ] 3.1 Construir el formulario de creación de eventos con título, categoría, lugar, fecha, hora, fecha límite y cupo, y verificar que un administrador pueda guardar un nuevo evento.
- [ ] 3.2 Implementar la validación para asegurar que la fecha límite de inscripción sea igual o anterior a la fecha del evento y verificar el mensaje de error si no se cumple.
- [ ] 3.3 Implementar la edición de eventos existentes y verificar que las modificaciones en título, lugar o cupos se guarden correctamente.
- [ ] 3.4 Implementar la eliminación de eventos y verificar que el evento se retire del catálogo y de la lista visible.

## 4. Portada y Catálogo con Búsqueda y Filtros (RF-008, RF-015)

- [ ] 4.1 Diseñar la portada principal con el banner del Colegio Mariscal Cáceres y las estadísticas de eventos, y verificar su visualización en pantallas móviles y escritorio.
- [ ] 4.2 Construir la cuadrícula del catálogo de eventos con tarjetas que muestren categoría, título, fecha y lugar, y verificar la correcta renderización visual.
- [ ] 4.3 Implementar la barra de búsqueda por nombre de evento y verificar que filtre las tarjetas en tiempo real.
- [ ] 4.4 Implementar los botones de filtro por categoría (Cultura, Deporte, Arte, Ciencia, Académico) y verificar que actualicen la lista de eventos.
- [ ] 4.5 Implementar los filtros por fecha (este mes, próximo mes) y estado (inscripción abierta, cupos agotados), y verificar su funcionamiento combinado con la búsqueda.

## 5. Control de Cupos e Inscripción en Tiempo Real (RF-007, RF-011)

- [ ] 5.1 Implementar la ventana modal de detalles del evento con información completa y verificar su apertura al hacer clic en "Ver detalles".
- [ ] 5.2 Implementar el cálculo y la barra visual de cupos ocupados versus cupo total, y verificar que el porcentaje se muestre con precisión.
- [ ] 5.3 Implementar el botón de inscripción directa para estudiantes y verificar la creación del registro en la tabla `INSCRIPCION`.
- [ ] 5.4 Implementar el bloqueo automático cuando los inscritos alcancen el cupo máximo y verificar que el botón cambie a "Sin cupos".
- [ ] 5.5 Implementar la validación de fecha límite para bloquear inscripciones extemporáneas y verificar que se muestre el estado "Inscripción cerrada".
- [ ] 5.6 Implementar la cancelación de inscripción previa a la fecha límite y verificar que el cupo se libere inmediatamente para otros estudiantes.

## 6. Perfil, Constancias y Notificaciones (RF-005, RF-009, RF-013)

- [ ] 6.1 Construir el panel de perfil del estudiante mostrando datos personales y grado/sección, y verificar su correcta visualización.
- [ ] 6.2 Implementar la sección "Mis inscripciones" con pestañas para activas y canceladas, y verificar que los estados correspondan al usuario activo.
- [ ] 6.3 Implementar la plantilla imprimible y descargable de la constancia de inscripción con código verificador único (ej. `MC-E1-xxxxx`) y verificar la apertura de la vista de impresión.
- [ ] 6.4 Implementar el panel de notificaciones dentro de la plataforma con indicador de avisos no leídos y verificar la llegada del aviso tras confirmar o cancelar una inscripción.

## 7. Verificación Integral del MVP Escolar

- [ ] 7.1 Realizar prueba de extremo a extremo del flujo del estudiante (explorar -> filtrar -> inscribirse -> descargar constancia) y verificar la generación del comprobante.
- [ ] 7.2 Realizar prueba de extremo a extremo del flujo administrativo (publicar evento -> editar fecha límite -> verificar cupos en catálogo -> eliminar evento) y verificar la persistencia.
- [ ] 7.3 Comprobar la usabilidad responsive en dispositivos móviles y navegadores principales (Chrome, Edge, Firefox, Safari) y verificar que no existan desbordes visuales.
