INSERT INTO institucion_educativa (nombre, dominio_correo, direccion)
VALUES ('Colegio Mariscal Cáceres', 'mariscal.edu.pe', 'Colegio Mariscal Cáceres')
ON CONFLICT (dominio_correo) DO NOTHING;

INSERT INTO rol (nombre, descripcion) VALUES
  ('estudiante', 'Estudiante del colegio'),
  ('docente', 'Docente autorizado'),
  ('administrador', 'Administrador del sistema')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO categoria (nombre, descripcion) VALUES
  ('Cultura', 'Eventos culturales'),
  ('Deporte', 'Eventos deportivos'),
  ('Arte', 'Eventos de arte'),
  ('Ciencia', 'Eventos de ciencia'),
  ('Académico', 'Eventos académicos')
ON CONFLICT (nombre) DO NOTHING;
