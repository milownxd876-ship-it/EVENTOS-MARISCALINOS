import { pool } from './db.js';

export const SELECT_EVENTOS = `
  SELECT e.id_evento, e.titulo, e.descripcion, e.lugar,
         e.fecha_inicio, e.fecha_fin, e.fecha_limite_inscripcion,
         e.cupo_maximo, e.es_abierto_otras_ie, e.es_destacado, e.estado,
         e.id_categoria, c.nombre AS categoria,
         e.id_creador, e.id_ie,
         MAX(img.url) AS url_imagen,
         COUNT(i.id_inscripcion) FILTER (WHERE i.estado = 'confirmada')::int AS cupos_ocupados,
         (e.cupo_maximo - COUNT(i.id_inscripcion) FILTER (WHERE i.estado = 'confirmada'))::int AS cupos_disponibles,
         (e.estado = 'activo' AND e.fecha_limite_inscripcion > now() AND (e.cupo_maximo - COUNT(i.id_inscripcion) FILTER (WHERE i.estado = 'confirmada')) > 0) AS inscripcion_abierta
    FROM evento e
    JOIN categoria c ON c.id_categoria = e.id_categoria
    LEFT JOIN inscripcion i ON i.id_evento = e.id_evento
    LEFT JOIN imagen_evento img ON img.id_evento = e.id_evento
`;

export async function obtenerEvento(id, db = pool) {
  const { rows } = await db.query(
    `${SELECT_EVENTOS} WHERE e.id_evento = $1 GROUP BY e.id_evento, c.nombre`,
    [id],
  );
  return rows[0] ?? null;
}

export function fechaLimiteVencida(fecha) {
  return new Date() >= new Date(fecha);
}
