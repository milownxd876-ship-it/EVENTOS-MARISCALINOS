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
            e.cupo_maximo, c.nombre AS categoria
       FROM inscripcion i
       JOIN evento e ON e.id_evento = i.id_evento
       JOIN categoria c ON c.id_categoria = e.id_categoria
      WHERE i.id_usuario = $1
      ORDER BY i.fecha_inscripcion DESC`,
    [req.user.id_usuario],
  );
  res.json({ inscripciones: rows });
});

router.delete('/inscripciones/:id', authRequired, requireRole('estudiante'), async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Identificador inválido' });

  try {
    const idEvento = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT i.id_inscripcion, i.id_usuario, i.id_evento, i.estado,
                e.fecha_limite_inscripcion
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
