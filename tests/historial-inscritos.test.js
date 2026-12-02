import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../server/app.js';
import { pool } from '../server/db.js';

test('RF-006: Historial de eventos pasados y nómina de inscritos', async (t) => {
  let adminToken = '';
  let studentToken = '';
  let studentId = 0;
  let idEventoPasado = 0;
  let idEventoActivo = 0;

  await t.test('Setup: Autenticación y creación de eventos de prueba', async () => {
    const resAdmin = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@mariscal.edu.pe', contrasena: 'Admin123!' });
    assert.equal(resAdmin.status, 200);
    adminToken = resAdmin.body.token;
    const adminId = resAdmin.body.usuario.id_usuario;

    const resEst = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });
    assert.equal(resEst.status, 200);
    studentToken = resEst.body.token;
    studentId = resEst.body.usuario.id_usuario;

    // Crear evento finalizado en el pasado
    const anteayer = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const haceTresDias = new Date(Date.now() - 72 * 60 * 60 * 1000);

    const { rows: pasRows } = await pool.query(
      `INSERT INTO evento (id_categoria, id_creador, id_ie, titulo, descripcion, lugar,
                           fecha_inicio, fecha_fin, fecha_limite_inscripcion, cupo_maximo, estado)
       VALUES (1, $4, 1,
               'Torneo Histórico de Ajedrez 2025', 'Evento escolar culminado', 'Auditorio Central',
               $1, $2, $3, 30, 'finalizado')
       RETURNING id_evento`,
      [anteayer.toISOString(), ayer.toISOString(), haceTresDias.toISOString(), adminId]
    );
    idEventoPasado = pasRows[0].id_evento;

    // Inscribir al estudiante en el evento pasado para verificar historial de nómina
    await pool.query(
      `INSERT INTO inscripcion (id_usuario, id_evento, estado) VALUES ($1, $2, 'confirmada')`,
      [studentId, idEventoPasado]
    );

    // Crear un evento activo para probar control de acceso a nómina
    const manana = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const pasado = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const hoy = new Date();

    const { rows: actRows } = await pool.query(
      `INSERT INTO evento (id_categoria, id_creador, id_ie, titulo, descripcion, lugar,
                           fecha_inicio, fecha_fin, fecha_limite_inscripcion, cupo_maximo, estado)
       VALUES (1, $4, 1,
               'Concurso de Robótica 2026', 'Competencia activa', 'Laboratorio',
               $1, $2, $3, 20, 'activo')
       RETURNING id_evento`,
      [manana.toISOString(), pasado.toISOString(), hoy.toISOString(), adminId]
    );
    idEventoActivo = actRows[0].id_evento;
  });

  await t.test('GET /api/eventos/historial retorna los eventos pasados o finalizados', async () => {
    const res = await request(app).get('/api/eventos/historial');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.eventos));

    const eventoEncontrado = res.body.eventos.find((e) => e.id_evento === idEventoPasado);
    assert.ok(eventoEncontrado, 'El evento pasado debe figurar en el historial');
    assert.equal(eventoEncontrado.titulo, 'Torneo Histórico de Ajedrez 2025');
    assert.ok(eventoEncontrado.cupos_ocupados >= 1);
  });

  await t.test('GET /api/eventos/:id/inscritos retorna la nómina completa para Administrador', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEventoPasado}/inscritos`)
      .set('Authorization', `Bearer ${adminToken}`);

    assert.equal(res.status, 200);
    assert.ok(res.body.evento);
    assert.equal(res.body.evento.id_evento, idEventoPasado);
    assert.ok(Array.isArray(res.body.inscritos));
    assert.ok(res.body.inscritos.length >= 1);

    const inscrito = res.body.inscritos.find((i) => i.id_usuario === studentId);
    assert.ok(inscrito, 'El estudiante inscrito debe estar presente en la nómina');
    assert.ok(inscrito.nombres);
    assert.ok(inscrito.apellidos);
    assert.ok(inscrito.correo);
    assert.equal(inscrito.estado, 'confirmada');
  });

  await t.test('Estudiante recibe 403 Forbidden al consultar la nómina de inscritos', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEventoPasado}/inscritos`)
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(res.status, 403);
  });

  await t.test('Petición no autenticada recibe 401 Unauthorized', async () => {
    const res = await request(app).get(`/api/eventos/${idEventoPasado}/inscritos`);
    assert.equal(res.status, 401);
  });

  await t.test('Consulta de evento inexistente retorna 404', async () => {
    const res = await request(app)
      .get('/api/eventos/999999/inscritos')
      .set('Authorization', `Bearer ${adminToken}`);

    assert.equal(res.status, 404);
  });

  await t.test('Cleanup: Eliminar datos de prueba', async () => {
    if (idEventoPasado) {
      await pool.query('DELETE FROM constancia WHERE id_inscripcion IN (SELECT id_inscripcion FROM inscripcion WHERE id_evento = $1)', [idEventoPasado]);
      await pool.query('DELETE FROM inscripcion WHERE id_evento = $1', [idEventoPasado]);
      await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEventoPasado]);
    }
    if (idEventoActivo) {
      await pool.query('DELETE FROM constancia WHERE id_inscripcion IN (SELECT id_inscripcion FROM inscripcion WHERE id_evento = $1)', [idEventoActivo]);
      await pool.query('DELETE FROM inscripcion WHERE id_evento = $1', [idEventoActivo]);
      await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEventoActivo]);
    }
  });
});
