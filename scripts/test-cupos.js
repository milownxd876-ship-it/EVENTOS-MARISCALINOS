import 'dotenv/config';
import { pool, withTransaction } from '../server/db.js';

const adminSql = {
  je: "SELECT id_ie FROM institucion_educativa WHERE dominio_correo = 'mariscal.edu.pe'",
  rol: "SELECT id_rol FROM rol WHERE nombre = 'administrador'",
  cat: "SELECT id_categoria FROM categoria WHERE nombre = 'Deporte'",
};

async function getOne(client, sql) {
  const { rows } = await client.query(sql);
  return rows[0];
}

const tmp = await pool.connect();
try {
  const ie = await getOne(tmp, adminSql.je);
  const rol = await getOne(tmp, adminSql.rol);
  const cat = await getOne(tmp, adminSql.cat);

  const stamp = Date.now();
  const { rows: users } = await tmp.query(
    `INSERT INTO usuario (id_ie, id_rol, nombres, apellidos, correo, contrasena_hash)
     VALUES ($1,$2,'Test','Admin',$3,'x'),($1,$2,'Test','A',$4,'x'),($1,$2,'Test','B',$5,'x')
     RETURNING id_usuario`,
    [ie.id_ie, rol.id_rol, `admin_${stamp}@mariscal.edu.pe`, `a_${stamp}@mariscal.edu.pe`, `b_${stamp}@mariscal.edu.pe`],
  );
  const [adminId, userA, userB] = users.map((r) => r.id_usuario);

  const { rows: ev } = await tmp.query(
    `INSERT INTO evento (id_categoria, id_creador, id_ie, titulo, descripcion, lugar,
       fecha_inicio, fecha_limite_inscripcion, cupo_maximo, estado)
     VALUES ($1,$2,$3,'Test último cupo','d','lugar', now() + interval '7 days', now() + interval '3 days', 1, 'activo')
     RETURNING id_evento`,
    [cat.id_categoria, adminId, ie.id_ie],
  );
  const eventoId = ev[0].id_evento;

  async function inscribir(idUsuario) {
    return withTransaction(async (client) => {
      const { rows } = await client.query('SELECT cupo_maximo, fecha_limite_inscripcion FROM evento WHERE id_evento = $1 FOR UPDATE', [eventoId]);
      const evento = rows[0];
      if (new Date() > new Date(evento.fecha_limite_inscripcion)) throw new Error('Inscripción cerrada');
      const { rows: cnt } = await client.query("SELECT COUNT(*)::int AS n FROM inscripcion WHERE id_evento = $1 AND estado = 'confirmada'", [eventoId]);
      if (cnt[0].n >= evento.cupo_maximo) throw new Error('Sin cupos');
      await client.query('INSERT INTO inscripcion (id_usuario, id_evento) VALUES ($1,$2)', [idUsuario, eventoId]);
      return 'confirmada';
    });
  }

  const results = await Promise.allSettled([inscribir(userA), inscribir(userB)]);
  const ok = results.filter((r) => r.status === 'fulfilled').length;
  const fail = results.filter((r) => r.status === 'rejected');
  const { rows: finalCnt } = await tmp.query("SELECT COUNT(*)::int AS n FROM inscripcion WHERE id_evento = $1 AND estado = 'confirmada'", [eventoId]);
  console.log(`inscripciones confirmadas: ${ok}, rechazadas: ${fail.length} (${fail[0]?.reason.message ?? '-'})`);
  console.log(`total confirmadas en BD: ${finalCnt[0].n}`);
  const pass = ok === 1 && finalCnt[0].n === 1 && fail[0]?.reason.message === 'Sin cupos';
  console.log(pass ? '1.11 OK: solo una solicitud al último cupo' : '1.11 FALLO');
  if (!pass) process.exitCode = 1;

  await tmp.query('DELETE FROM inscripcion WHERE id_evento = $1', [eventoId]);
  await tmp.query('DELETE FROM evento WHERE id_evento = $1', [eventoId]);
  await tmp.query('DELETE FROM usuario WHERE id_usuario = ANY($1)', [[adminId, userA, userB]]);
} finally {
  tmp.release();
  await pool.end();
}
