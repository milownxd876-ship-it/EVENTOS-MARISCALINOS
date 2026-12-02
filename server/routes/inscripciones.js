import { Router } from 'express';
import { pool, withTransaction } from '../db.js';
import { authRequired, requireRole } from '../auth.js';
import { obtenerEvento } from '../cupos.js';

const router = Router();

router.get('/mis-inscripciones', authRequired, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.id_inscripcion, i.estado, i.fecha_inscripcion, i.fecha_cancelacion,
            e.id_evento, e.titulo, e.descripcion, e.lugar,
            e.fecha_inicio, e.fecha_fin, e.fecha_limite_inscripcion,
            e.cupo_maximo, c.nombre AS categoria,
            con.id_constancia, con.codigo_verificacion, con.fecha_emision
       FROM inscripcion i
       JOIN evento e ON e.id_evento = i.id_evento
       JOIN categoria c ON c.id_categoria = e.id_categoria
       LEFT JOIN constancia con ON con.id_inscripcion = i.id_inscripcion
      WHERE i.id_usuario = $1
      ORDER BY i.fecha_inscripcion DESC`,
    [req.user.id_usuario],
  );
  res.json({ inscripciones: rows });
});

router.get('/inscripciones/:id/constancia', authRequired, async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Identificador inválido' });

  try {
    const { rows } = await pool.query(
      `SELECT con.id_constancia, con.codigo_verificacion, con.fecha_emision,
              i.id_inscripcion, i.estado, i.fecha_inscripcion,
              u.id_usuario, u.nombres, u.apellidos, u.correo, u.grado_seccion,
              ie.nombre AS institucion,
              e.id_evento, e.titulo, e.descripcion, e.lugar, e.fecha_inicio, e.fecha_fin,
              c.nombre AS categoria
         FROM constancia con
         JOIN inscripcion i ON i.id_inscripcion = con.id_inscripcion
         JOIN usuario u ON u.id_usuario = i.id_usuario
         JOIN institucion_educativa ie ON ie.id_ie = u.id_ie
         JOIN evento e ON e.id_evento = i.id_evento
         JOIN categoria c ON c.id_categoria = e.id_categoria
        WHERE i.id_inscripcion = $1`,
      [id],
    );

    if (!rows.length) {
      return res.status(404).json({ error: 'Constancia no encontrada para esta inscripción' });
    }

    const constancia = rows[0];
    if (constancia.id_usuario !== req.user.id_usuario && !['administrador', 'docente'].includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para ver esta constancia' });
    }

    return res.json({ constancia });
  } catch (err) {
    return next(err);
  }
});

router.get('/constancias/verificar/:codigo', async (req, res, next) => {
  const codigo = String(req.params.codigo).trim();
  try {
    const { rows } = await pool.query(
      `SELECT con.codigo_verificacion, con.fecha_emision,
              u.nombres, u.apellidos, ie.nombre AS institucion,
              e.titulo AS evento, e.lugar, e.fecha_inicio,
              c.nombre AS categoria
         FROM constancia con
         JOIN inscripcion i ON i.id_inscripcion = con.id_inscripcion
         JOIN usuario u ON u.id_usuario = i.id_usuario
         JOIN institucion_educativa ie ON ie.id_ie = u.id_ie
         JOIN evento e ON e.id_evento = i.id_evento
         JOIN categoria c ON c.id_categoria = e.id_categoria
        WHERE con.codigo_verificacion = $1 AND i.estado = 'confirmada'`,
      [codigo],
    );
    if (!rows.length) {
      return res.status(404).json({ valida: false, error: 'Código de constancia no válido o revocada' });
    }
    return res.json({ valida: true, constancia: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.get('/notificaciones', authRequired, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id_notificacion, id_evento, tipo, canal, mensaje, leida, fecha_envio
         FROM notificacion
        WHERE id_usuario = $1
        ORDER BY fecha_envio DESC
        LIMIT 50`,
      [req.user.id_usuario],
    );
    return res.json({ notificaciones: rows });
  } catch (err) {
    return next(err);
  }
});

router.patch('/notificaciones/leer-todas', authRequired, async (req, res, next) => {
  try {
    await pool.query(
      `UPDATE notificacion SET leida = true WHERE id_usuario = $1 AND leida = false`,
      [req.user.id_usuario],
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.delete('/inscripciones/:id', authRequired, requireRole('estudiante'), async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Identificador inválido' });

  try {
    const idEvento = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT i.id_inscripcion, i.id_usuario, i.id_evento, i.estado,
                e.titulo, e.fecha_limite_inscripcion
           FROM inscripcion i
           JOIN evento e ON e.id_evento = i.id_evento
          WHERE i.id_inscripcion = $1
            FOR UPDATE OF i`,
        [id],
      );
      if (!rows.length) throw errorHttp(404, 'Inscripción no encontrada');

      const inscripcion = rows[0];
      if (inscripcion.id_usuario !== req.user.id_usuario) {
        throw errorHttp(403, 'No puedes cancelar una inscripción ajena');
      }
      if (inscripcion.estado !== 'confirmada') {
        throw errorHttp(409, 'La inscripción no está confirmada');
      }
      if (new Date() >= new Date(inscripcion.fecha_limite_inscripcion)) {
        throw errorHttp(409, 'La cancelación está fuera de plazo');
      }

      await client.query(
        `UPDATE inscripcion
            SET estado = 'cancelada', fecha_cancelacion = now()
          WHERE id_inscripcion = $1`,
        [id],
      );

      await client.query(
        `INSERT INTO notificacion (id_usuario, id_evento, tipo, mensaje)
         VALUES ($1, $2, 'cancelacion', $3)`,
        [inscripcion.id_usuario, inscripcion.id_evento, `Has cancelado tu cupo para "${inscripcion.titulo}".`],
      );

      await client.query(
        `INSERT INTO log_auditoria (id_usuario, accion, entidad_afectada, id_entidad)
         VALUES ($1, 'cancelar', 'inscripcion', $2)`,
        [inscripcion.id_usuario, id],
      );

      return inscripcion.id_evento;
    });

    const evento = await obtenerEvento(idEvento);
    return res.json({ evento });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    return next(err);
  }
});

function errorHttp(status, mensaje) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

export default router;
