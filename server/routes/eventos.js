import { Router } from 'express';
import { pool, withTransaction } from '../db.js';
import { authRequired, requireRole } from '../auth.js';
import { SELECT_EVENTOS, obtenerEvento, fechaLimiteVencida } from '../cupos.js';
import { guardarAficheEvento } from '../utils/uploadImage.js';
import { serializarCsv } from '../utils/csvSerializer.js';

export async function calcularCupos(idEvento, client = pool) {
  const { rows } = await client.query(
    `SELECT e.cupo_maximo,
            COUNT(i.id_inscripcion) FILTER (WHERE i.estado = 'confirmada')::int AS cupos_ocupados,
            (e.cupo_maximo - COUNT(i.id_inscripcion) FILTER (WHERE i.estado = 'confirmada'))::int AS cupos_disponibles
       FROM evento e
       LEFT JOIN inscripcion i ON i.id_evento = e.id_evento
      WHERE e.id_evento = $1
      GROUP BY e.id_evento`,
    [idEvento],
  );
  if (!rows.length) return null;
  return rows[0];
}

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

router.get('/historial', async (req, res) => {
  const { rows } = await pool.query(
    `${SELECT_EVENTOS}
     WHERE e.fecha_fin < NOW() OR (e.fecha_fin IS NULL AND e.fecha_inicio < NOW()) OR e.estado = 'finalizado'
     GROUP BY e.id_evento, c.nombre
     ORDER BY e.fecha_inicio DESC`
  );
  res.json({ eventos: rows });
});

router.get('/:id/inscritos', authRequired, requireRole('administrador', 'docente'), async (req, res) => {
  const idEvento = Number(req.params.id);
  if (!Number.isInteger(idEvento)) return res.status(400).json({ error: 'Identificador inválido' });

  const { rows: eventos } = await pool.query('SELECT id_evento, titulo FROM evento WHERE id_evento = $1', [idEvento]);
  if (!eventos.length) return res.status(404).json({ error: 'Evento no encontrado' });

  const { rows: inscritos } = await pool.query(
    `SELECT i.id_inscripcion,
            i.estado,
            i.fecha_inscripcion,
            u.id_usuario,
            u.nombres,
            u.apellidos,
            u.correo,
            u.grado_seccion,
            ie.nombre AS institucion,
            con.id_constancia,
            con.codigo_verificacion,
            con.url_pdf
       FROM inscripcion i
       JOIN usuario u ON u.id_usuario = i.id_usuario
       LEFT JOIN institucion_educativa ie ON ie.id_ie = u.id_ie
       LEFT JOIN constancia con ON con.id_inscripcion = i.id_inscripcion
      WHERE i.id_evento = $1
      ORDER BY u.apellidos ASC, u.nombres ASC`,
    [idEvento]
  );

  return res.json({
    evento: eventos[0],
    total: inscritos.length,
    inscritos,
  });
});

router.post('/:id/imagen', authRequired, requireRole('administrador', 'docente'), async (req, res, next) => {
  const idEvento = Number(req.params.id);
  if (!Number.isInteger(idEvento)) return res.status(400).json({ error: 'Identificador inválido' });

  const { rows: eventos } = await pool.query('SELECT id_evento FROM evento WHERE id_evento = $1', [idEvento]);
  if (!eventos.length) return res.status(404).json({ error: 'Evento no encontrado' });

  const { imagen, imagen_base64, nombre_archivo } = req.body ?? {};
  const data = imagen || imagen_base64;
  if (!data) {
    return res.status(400).json({ error: 'No se proporcionó ningún archivo de imagen' });
  }

  try {
    const { url, formato, tamanoMb } = guardarAficheEvento(idEvento, data, nombre_archivo);

    await pool.query('DELETE FROM imagen_evento WHERE id_evento = $1', [idEvento]);
    await pool.query(
      'INSERT INTO imagen_evento (id_evento, url, formato, tamano_mb) VALUES ($1, $2, $3, $4)',
      [idEvento, url, formato, tamanoMb]
    );

    const eventoActualizado = await obtenerEvento(idEvento);
    return res.status(201).json({
      mensaje: 'Afiche subido exitosamente',
      url_imagen: url,
      evento: eventoActualizado,
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    return next(err);
  }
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
    let constanciaCreada = null;
    await withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT id_evento, titulo, cupo_maximo, fecha_limite_inscripcion, estado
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

      const { rows: nuevaInsc } = await client.query(
        `INSERT INTO inscripcion (id_usuario, id_evento) VALUES ($1, $2) RETURNING id_inscripcion`,
        [req.user.id_usuario, idEvento],
      );
      const idInscripcion = nuevaInsc[0].id_inscripcion;

      const codigoVerif = `MC-E${idEvento}-${idInscripcion}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      const { rows: cRows } = await client.query(
        `INSERT INTO constancia (id_inscripcion, codigo_verificacion, url_pdf)
         VALUES ($1, $2, $3)
         RETURNING id_constancia, codigo_verificacion, fecha_emision`,
        [idInscripcion, codigoVerif, `/api/inscripciones/${idInscripcion}/constancia`],
      );
      constanciaCreada = cRows[0];

      await client.query(
        `INSERT INTO notificacion (id_usuario, id_evento, tipo, mensaje)
         VALUES ($1, $2, 'inscripcion_confirmada', $3)`,
        [req.user.id_usuario, idEvento, `Tu inscripción en "${evento.titulo}" ha sido confirmada.`],
      );

      await client.query(
        `INSERT INTO log_auditoria (id_usuario, accion, entidad_afectada, id_entidad)
         VALUES ($1, 'inscribirse', 'inscripcion', $2)`,
        [req.user.id_usuario, idInscripcion],
      );
    });

    const evento = await obtenerEvento(idEvento);
    return res.status(201).json({ evento, constancia: constanciaCreada });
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

// RF-012: Exportar lista de asistencia en CSV
router.get(
  '/:id/exportar-asistencia',
  authRequired,
  requireRole('administrador', 'docente'),
  async (req, res) => {
    const idEvento = Number(req.params.id);
    if (!Number.isInteger(idEvento)) {
      return res.status(400).json({ error: 'Identificador inválido' });
    }

    // Verificar que el evento exista
    const { rows: eventos } = await pool.query(
      'SELECT id_evento, titulo, lugar, fecha_inicio, cupo_maximo FROM evento WHERE id_evento = $1',
      [idEvento],
    );
    if (!eventos.length) return res.status(404).json({ error: 'Evento no encontrado' });
    const evento = eventos[0];

    // Consulta de inscritos: une inscripcion, usuario, institucion_educativa y constancia
    const { rows: inscritos } = await pool.query(
      `SELECT
          ROW_NUMBER() OVER (ORDER BY u.apellidos ASC, u.nombres ASC) AS numero,
          u.nombres,
          u.apellidos,
          u.correo,
          COALESCE(ie.nombre, 'Mariscal Cáceres') AS institucion,
          COALESCE(u.grado_seccion, '')             AS grado_seccion,
          TO_CHAR(i.fecha_inscripcion AT TIME ZONE 'America/Lima', 'DD/MM/YYYY HH24:MI') AS fecha_inscripcion,
          i.estado,
          COALESCE(con.codigo_verificacion, '')     AS codigo_constancia
       FROM inscripcion i
       JOIN usuario u ON u.id_usuario = i.id_usuario
       LEFT JOIN institucion_educativa ie ON ie.id_ie = u.id_ie
       LEFT JOIN constancia con ON con.id_inscripcion = i.id_inscripcion
      WHERE i.id_evento = $1
      ORDER BY u.apellidos ASC, u.nombres ASC`,
      [idEvento],
    );

    // Encabezado del archivo con metadatos del evento
    const fechaEvento = new Date(evento.fecha_inicio).toLocaleString('es-PE', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'America/Lima',
    });

    const encabezadosMeta = [
      ['Evento', evento.titulo],
      ['Lugar', evento.lugar],
      ['Fecha y hora', fechaEvento],
      ['Total de inscritos', String(inscritos.length)],
      [],  // fila en blanco separadora
    ];

    const columnas = [
      'N°',
      'Nombres',
      'Apellidos',
      'Correo Institucional',
      'Institución Educativa',
      'Grado y Sección',
      'Fecha de Inscripción',
      'Estado',
      'Código de Constancia',
      'Asistencia [ ]',
    ];

    const filasDatos = inscritos.map((r) => [
      r.numero,
      r.nombres,
      r.apellidos,
      r.correo,
      r.institucion,
      r.grado_seccion,
      r.fecha_inscripcion,
      r.estado,
      r.codigo_constancia,
      '',  // columna de asistencia en blanco para marcar a mano
    ]);

    // Serializar: bloques de metadatos + columnas + datos
    const todasLasFilas = [...encabezadosMeta, columnas, ...filasDatos];
    // Usamos encabezados vacíos y pasamos todo como filas para mantener una sola llamada
    const csvContent = serializarCsv([], todasLasFilas);

    // Nombre del archivo con fecha de hoy
    const fechaHoy = new Date().toISOString().slice(0, 10);
    const nombreArchivo = `asistencia-evento-${idEvento}-${fechaHoy}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
    return res.send(csvContent);
  },
);

export default router;
