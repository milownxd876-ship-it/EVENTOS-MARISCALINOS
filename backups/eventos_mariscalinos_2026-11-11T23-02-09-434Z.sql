-- Respaldo eventos_mariscalinos 2026-11-11T23:02:09.435Z

-- Tabla institucion_educativa (1 filas)
INSERT INTO "institucion_educativa" (id_ie, nombre, dominio_correo, direccion) VALUES (1, 'Colegio Mariscal Cáceres', 'mariscal.edu.pe', 'Colegio Mariscal Cáceres');

-- Tabla rol (3 filas)
INSERT INTO "rol" (id_rol, nombre, descripcion) VALUES (1, 'estudiante', 'Estudiante del colegio');
INSERT INTO "rol" (id_rol, nombre, descripcion) VALUES (2, 'docente', 'Docente autorizado');
INSERT INTO "rol" (id_rol, nombre, descripcion) VALUES (3, 'administrador', 'Administrador del sistema');

-- Tabla usuario (3 filas)
INSERT INTO "usuario" (id_usuario, id_ie, id_rol, nombres, apellidos, correo, contrasena_hash, grado_seccion, acepta_privacidad, fecha_registro) VALUES (1, 1, 3, 'Admin', 'Mariscal', 'admin@mariscal.edu.pe', '$2b$10$OnAu8cTFs8qu.R.fpzkMZ.N4QRiLMd3D1N.s.dgLrlAeGiJjRrvSG', NULL, false, '2026-11-11T23:01:46.589Z');
INSERT INTO "usuario" (id_usuario, id_ie, id_rol, nombres, apellidos, correo, contrasena_hash, grado_seccion, acepta_privacidad, fecha_registro) VALUES (2, 1, 2, 'Docente', 'Mariscal', 'docente@mariscal.edu.pe', '$2b$10$clTx4/kjK8kOv4PB1BEbGOj055srXR9CQgOFZ/GeKHlQzLJeO6USG', NULL, false, '2026-11-11T23:01:46.589Z');
INSERT INTO "usuario" (id_usuario, id_ie, id_rol, nombres, apellidos, correo, contrasena_hash, grado_seccion, acepta_privacidad, fecha_registro) VALUES (3, 1, 1, 'Estudiante', 'Mariscal', 'estudiante@mariscal.edu.pe', '$2b$10$2ytz9bk4//RMP4S2INkHIujysV9LNaOK2ZiJ6XWYcnbgMVqM9Ok7y', '5.° A', false, '2026-11-11T23:01:46.589Z');

-- Tabla categoria (5 filas)
INSERT INTO "categoria" (id_categoria, nombre, descripcion) VALUES (1, 'Cultura', 'Eventos culturales');
INSERT INTO "categoria" (id_categoria, nombre, descripcion) VALUES (2, 'Deporte', 'Eventos deportivos');
INSERT INTO "categoria" (id_categoria, nombre, descripcion) VALUES (3, 'Arte', 'Eventos de arte');
INSERT INTO "categoria" (id_categoria, nombre, descripcion) VALUES (4, 'Ciencia', 'Eventos de ciencia');
INSERT INTO "categoria" (id_categoria, nombre, descripcion) VALUES (5, 'Académico', 'Eventos académicos');

-- Tabla evento (0 filas)

-- Tabla inscripcion (0 filas)

-- Tabla constancia (0 filas)

-- Tabla imagen_evento (0 filas)

-- Tabla notificacion (0 filas)

-- Tabla log_auditoria (0 filas)

