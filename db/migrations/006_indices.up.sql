CREATE INDEX idx_evento_categoria ON evento (id_categoria);
CREATE INDEX idx_evento_fecha_inicio ON evento (fecha_inicio);
CREATE INDEX idx_evento_estado ON evento (estado);
CREATE INDEX idx_evento_destacado ON evento (es_destacado) WHERE es_destacado = true;
CREATE INDEX idx_inscripcion_evento_estado ON inscripcion (id_evento, estado);
CREATE INDEX idx_inscripcion_usuario ON inscripcion (id_usuario);
CREATE INDEX idx_notificacion_usuario_leida ON notificacion (id_usuario, leida);
CREATE INDEX idx_log_auditoria_usuario_fecha ON log_auditoria (id_usuario, fecha_hora DESC);
