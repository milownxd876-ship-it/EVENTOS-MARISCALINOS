import { Router } from 'express';
import { pool, withTransaction } from '../db.js';
import { authRequired, requireRole } from '../auth.js';
import { SELECT_EVENTOS, obtenerEvento, fechaLimiteVencida } from '../cupos.js';

const router = Router();

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function validarEvento(body) {
  const {
    titulo,
    descripcion,
    id_categoria,
    lugar,
    fecha_inicio,
    fecha_limite_inscripcion,
    fecha_fin,
    cupo_maximo,
  } = body ?? {};

  if (!titulo?.trim() || !descripcion?.trim() || !lugar?.trim() || !id_categoria) {
    return { error: 'Título, descripción, categoría y lugar son obligatorios' };
  }

  const inicio = parseDate(fecha_inicio);
  const limite = parseDate(fecha_limite_inscripcion);
  const fin = fecha_fin ? parseDate(fecha_fin) : null;

  if (!inicio || !limite) {
    return { error: 'La fecha del evento y la fecha límite son obligatorias' };
  }
  if (limite > inicio) {
    return {
      error: 'La fecha límite de inscripción debe ser igual o anterior a la fecha del evento',
    };
  }
  if (fecha_fin && !fin) {
    return { error: 'La fecha de fin no es válida' };
  }
  if (fin && fin < inicio) {
    return { error: 'La fecha de fin debe ser posterior o igual a la fecha de inicio' };
  }

  const cupo = Number(cupo_maximo);
  if (!Number.isInteger(cupo) || cupo <= 0) {
    return { error: 'El cupo máximo debe ser un número entero mayor que cero' };
  }

  return {
    datos: {
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      id_categoria: Number(id_categoria),
      lugar: lugar.trim(),
      fecha_inicio: inicio.toISOString(),
      fecha_fin: fin ? fin.toISOString() : null,
      fecha_limite_inscripcion: limite.toISOString(),
      cupo_maximo: cupo,
      es_abierto_otras_ie: Boolean(body.es_abierto_otras_ie),
      es_destacado: Boolean(body.es_destacado),
      estado: ['activo', 'cerrado', 'finalizado'].includes(body.estado) ? body.estado : 'activo',
    },
  };
}

router.get('/', async (req, res) => {
  const { rows } = await pool.query(`${SELECT_EVENTOS} GROUP BY e.id_evento, c.nombre ORDER BY e.fecha_inicio ASC`);
  res.json({ eventos: rows });
});

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Identificador inválido' });
  const evento = await obtenerEvento(id);
  if (!evento) return res.status(404).json({ error: 'Evento no encontrado' });
  return res.json({ evento });
});

function errorHttp(status, mensaje) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

router.post('/:id/inscripciones', authRequired, requireRole('estudiante'), async (req, res, next) => {
  const idEvento = Number(req.params.id);
  if (!Number.isInteger(idEvento)) return res.status(400).json({ error: 'Identificador inválido' });

  try {
    await withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT id_evento, cupo_maximo, fecha_limite_inscripcion, estado
           FROM evento WHERE id_evento = $1 FOR UPDATE`,
        [idEvento],
      );
      if (!rows.length) throw errorHttp(404, 'Evento no encontrado');

      const evento = rows[0];
      if (evento.estado !== 'activo') {
        throw errorHttp(409, 'El evento no está abierto para inscripciones');
      }
      if (fechaLimiteVencida(evento.fecha_limite_inscripcion)) {
        throw errorHttp(409, 'Inscripción cerrada');
      }

      const { rows: existentes } = await client.query(
        `SELECT 1 FROM inscripcion
          WHERE id_usuario = $1 AND id_evento = $2 AND estado = 'confirmada'`,
        [req.user.id_usuario, idEvento],
      );
      if (existentes.length) throw errorHttp(409, 'Ya estás inscrito en este evento');

      const { rows: conteo } = await client.query(
        `SELECT COUNT(*)::int AS ocupados FROM inscripcion
          WHERE id_evento = $1 AND estado = 'confirmada'`,
        [idEvento],
      );
      if (conteo[0].ocupados >= evento.cupo_maximo) throw errorHttp(409, 'Sin cupos');

      await client.query(
        `INSERT INTO inscripcion (id_usuario, id_evento) VALUES ($1, $2)`,
        [req.user.id_usuario, idEvento],
      );
    });

    const evento = await obtenerEvento(idEvento);
    return res.status(201).json({ evento });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Ya estás inscrito en este evento' });
    }
    return next(err);
  }
});

router.post('/', authRequired, requireRole('administrador', 'docente'), async (req, res) => {
  const { error, datos } = validarEvento(req.body);
  if (error) return res.status(400).json({ error });

  const { rows: usuarios } = await pool.query('SELECT id_ie FROM usuario WHERE id_usuario = $1', [req.user.id_usuario]);
  if (!usuarios.length) return res.status(404).json({ error: 'Usuario no encontrado' });

  const { rows } = await pool.query(
    `INSERT INTO evento
       (id_categoria, id_creador, id_ie, titulo, descripcion, lugar, fecha_inicio, fecha_fin,
        fecha_limite_inscripcion, cupo_maximo, es_abierto_otras_ie, es_destacado, estado)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING id_evento`,
    [
      datos.id_categoria,
      req.user.id_usuario,
      usuarios[0].id_ie,
      datos.titulo,
      datos.descripcion,
      datos.lugar,
      datos.fecha_inicio,
      datos.fecha_fin,
      datos.fecha_limite_inscripcion,
      datos.cupo_maximo,
      datos.es_abierto_otras_ie,
      datos.es_destacado,
      datos.estado,
    ],
  );

  const creado = await obtenerEvento(rows[0].id_evento);
  res.status(201).json({ evento: creado });
});

router.put('/:id', authRequired, requireRole('administrador', 'docente'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Identificador inválido' });

  const { error, datos } = validarEvento(req.body);
  if (error) return res.status(400).json({ error });

  const { rowCount } = await pool.query(
    `UPDATE evento SET
        id_categoria = $2, titulo = $3, descripcion = $4, lugar = $5,
        fecha_inicio = $6, fecha_fin = $7, fecha_limite_inscripcion = $8,
        cupo_maximo = $9, es_abierto_otras_ie = $10, es_destacado = $11, estado = $12
      WHERE id_evento = $1`,
    [
      id,
      datos.id_categoria,
      datos.titulo,
      datos.descripcion,
      datos.lugar,
      datos.fecha_inicio,
      datos.fecha_fin,
      datos.fecha_limite_inscripcion,
      datos.cupo_maximo,
      datos.es_abierto_otras_ie,
      datos.es_destacado,
      datos.estado,
    ],
  );
  if (!rowCount) return res.status(404).json({ error: 'Evento no encontrado' });

  const evento = await obtenerEvento(id);
  return res.json({ evento });
});

router.delete('/:id', authRequired, requireRole('administrador', 'docente'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Identificador inválido' });
  const { rowCount } = await pool.query('DELETE FROM evento WHERE id_evento = $1', [id]);
  if (!rowCount) return res.status(404).json({ error: 'Evento no encontrado' });
  return res.status(204).end();
});

export default router;
