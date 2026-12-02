/**
 * tests/exportarAsistencia.test.js
 * Pruebas de integración para RF-012: Exportar asistencia CSV.
 * Ejecutar: node --test tests/exportarAsistencia.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../server/app.js';
import { pool } from '../server/db.js';

test('Integración: Exportar asistencia CSV (RF-012)', async (t) => {
  let tokenAdmin = '';
  let tokenDocente = '';
  let tokenEstudiante = '';
  let idEvento = 0;

  // -------------------------------------------------------------------------
  // Setup: obtener tokens y crear un evento de prueba
  // -------------------------------------------------------------------------
  await t.test('Setup: Login admin, docente y estudiante', async () => {
    const resAdmin = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@mariscal.edu.pe', contrasena: 'Admin123!' });
    assert.equal(resAdmin.status, 200, 'El admin debe poder iniciar sesión');
    tokenAdmin = resAdmin.body.token;

    const resDoc = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'docente@mariscal.edu.pe', contrasena: 'Docente123!' });
    assert.equal(resDoc.status, 200, 'El docente debe poder iniciar sesión');
    tokenDocente = resDoc.body.token;

    const resEst = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });
    assert.equal(resEst.status, 200, 'El estudiante debe poder iniciar sesión');
    tokenEstudiante = resEst.body.token;
  });

  await t.test('Setup: Crear evento de prueba para exportación', async () => {
    const { rows: adminRows } = await pool.query(
      "SELECT id_usuario FROM usuario WHERE correo = 'admin@mariscal.edu.pe'",
    );
    const idAdmin = adminRows[0]?.id_usuario || 1;

    const { rows } = await pool.query(
      `INSERT INTO evento (
        id_ie, id_creador, id_categoria, titulo, descripcion, lugar,
        fecha_inicio, fecha_fin, fecha_limite_inscripcion, cupo_maximo,
        es_abierto_otras_ie, estado
      ) VALUES (
        1, $1, 1, 'Evento Test CSV Export',
        'Evento para prueba de exportación de asistencia.',
        'Aula Magna',
        NOW() + INTERVAL '5 days',
        NOW() + INTERVAL '5 days 3 hours',
        NOW() + INTERVAL '3 days',
        30, false, 'activo'
      ) RETURNING id_evento`,
      [idAdmin],
    );
    idEvento = rows[0].id_evento;
    assert.ok(idEvento > 0, 'Debe crearse el evento de prueba');
  });

  // -------------------------------------------------------------------------
  // 1. Acceso correcto: 200 con CSV para administrador
  // -------------------------------------------------------------------------
  await t.test('1. Administrador recibe 200 y contenido CSV con BOM', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/exportar-asistencia`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200, 'Debe responder 200 para administrador');
    assert.ok(
      res.headers['content-type']?.includes('text/csv'),
      'Content-Type debe ser text/csv',
    );
    assert.ok(
      res.headers['content-disposition']?.includes('attachment'),
      'Content-Disposition debe ser attachment',
    );
    assert.ok(
      res.headers['content-disposition']?.includes(`asistencia-evento-${idEvento}`),
      'El nombre del archivo debe incluir el id del evento',
    );
    // Verificar BOM UTF-8 al inicio
    assert.ok(
      res.text.startsWith('\uFEFF') || res.text.charCodeAt(0) === 0xFEFF,
      'El CSV debe iniciar con BOM UTF-8',
    );
    // Verificar que contiene el título del evento
    assert.ok(res.text.includes('Evento Test CSV Export'), 'El CSV debe contener el título del evento');
  });

  // -------------------------------------------------------------------------
  // 2. Acceso correcto: 200 con CSV para docente
  // -------------------------------------------------------------------------
  await t.test('2. Docente recibe 200 y contenido CSV válido', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/exportar-asistencia`)
      .set('Authorization', `Bearer ${tokenDocente}`);

    assert.equal(res.status, 200, 'Debe responder 200 para docente');
    assert.ok(res.headers['content-type']?.includes('text/csv'));
  });

  // -------------------------------------------------------------------------
  // 3. Rechazo: 403 para estudiante autenticado
  // -------------------------------------------------------------------------
  await t.test('3. Estudiante autenticado recibe 403 Forbidden', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/exportar-asistencia`)
      .set('Authorization', `Bearer ${tokenEstudiante}`);

    assert.equal(res.status, 403, 'Debe responder 403 para rol estudiante');
  });

  // -------------------------------------------------------------------------
  // 4. Rechazo: 401 para solicitud sin token
  // -------------------------------------------------------------------------
  await t.test('4. Solicitud sin autenticación recibe 401 Unauthorized', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/exportar-asistencia`);

    assert.equal(res.status, 401, 'Debe responder 401 para solicitud no autenticada');
  });

  // -------------------------------------------------------------------------
  // 5. CSV contiene las columnas esperadas según spec RF-012
  // -------------------------------------------------------------------------
  await t.test('5. El CSV contiene las columnas definidas en RF-012', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/exportar-asistencia`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200);
    const csv = res.text;
    assert.ok(csv.includes('Nombres'), 'Debe tener columna Nombres');
    assert.ok(csv.includes('Apellidos'), 'Debe tener columna Apellidos');
    assert.ok(csv.includes('Correo Institucional'), 'Debe tener columna Correo Institucional');
    assert.ok(csv.includes('Institución Educativa'), 'Debe tener columna Institución Educativa');
    assert.ok(csv.includes('Asistencia [ ]'), 'Debe tener columna Asistencia [ ]');
    assert.ok(csv.includes('Código de Constancia'), 'Debe tener columna Código de Constancia');
  });

  // -------------------------------------------------------------------------
  // 6. 404 para evento inexistente
  // -------------------------------------------------------------------------
  await t.test('6. Evento inexistente devuelve 404', async () => {
    const res = await request(app)
      .get('/api/eventos/999999/exportar-asistencia')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 404, 'Debe responder 404 para evento que no existe');
  });

  // -------------------------------------------------------------------------
  // Teardown
  // -------------------------------------------------------------------------
  await t.test('Teardown: Eliminar evento de prueba', async () => {
    await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEvento]);
  });
});
