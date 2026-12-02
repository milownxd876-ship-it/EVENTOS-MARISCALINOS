/**
 * tests/integration/eventos-afiches.test.js
 * Pruebas de integración: CRUD de eventos y subida de afiches.
 * Ejecutar: node --test tests/integration/eventos-afiches.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Imagen PNG 1×1 pixel en base64 (sin Data URI, formato puro)
const PNG_1X1_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const PNG_DATA_URI = `data:image/png;base64,${PNG_1X1_B64}`;

test('Integración: CRUD de Eventos y Afiches (PostgreSQL)', async (t) => {
  const ts = Date.now();
  let tokenAdmin = '';
  let tokenEstudiante = '';
  let idEventoCreado = 0;

  // ---------------------------------------------------------------------------
  // Setup: obtener tokens
  // ---------------------------------------------------------------------------
  await t.test('Setup: Login admin y estudiante', async () => {
    const resAdmin = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@mariscal.edu.pe', contrasena: 'Admin123!' });
    assert.equal(resAdmin.status, 200);
    tokenAdmin = resAdmin.body.token;

    const resEst = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });
    assert.equal(resEst.status, 200);
    tokenEstudiante = resEst.body.token;
  });

  // ---------------------------------------------------------------------------
  // 1. Creación de evento por admin
  // ---------------------------------------------------------------------------
  await t.test('1. Admin crea un evento y recibe 201 con datos completos', async () => {
    const res = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        titulo: `Festival de Arte ${ts}`,
        descripcion: 'Concurso anual de arte escolar.',
        id_categoria: 1,
        lugar: 'Auditorio Principal',
        fecha_inicio: new Date(Date.now() + 7 * 86400000).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 5 * 86400000).toISOString(),
        cupo_maximo: 40,
        es_abierto_otras_ie: false,
        es_destacado: true,
        estado: 'activo',
      });

    assert.equal(res.status, 201);
    assert.ok(res.body.evento.id_evento > 0);
    assert.equal(res.body.evento.titulo, `Festival de Arte ${ts}`);
    assert.equal(res.body.evento.cupo_maximo, 40);
    idEventoCreado = res.body.evento.id_evento;
  });

  // ---------------------------------------------------------------------------
  // 2. Rechazo de creación sin campos obligatorios
  // ---------------------------------------------------------------------------
  await t.test('2. Creación de evento sin título devuelve 400', async () => {
    const res = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        descripcion: 'Sin título',
        id_categoria: 1,
        lugar: 'Aula',
        fecha_inicio: new Date(Date.now() + 7 * 86400000).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 5 * 86400000).toISOString(),
        cupo_maximo: 10,
      });

    assert.equal(res.status, 400);
  });

  // ---------------------------------------------------------------------------
  // 3. Rechazo de fecha_limite > fecha_inicio
  // ---------------------------------------------------------------------------
  await t.test('3. Fecha límite posterior a fecha de inicio devuelve 400', async () => {
    const res = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        titulo: 'Evento con fechas inválidas',
        descripcion: 'Test',
        id_categoria: 1,
        lugar: 'Aula',
        fecha_inicio: new Date(Date.now() + 3 * 86400000).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 7 * 86400000).toISOString(),
        cupo_maximo: 10,
      });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.includes('fecha límite'));
  });

  // ---------------------------------------------------------------------------
  // 4. Estudiante no puede crear eventos (403)
  // ---------------------------------------------------------------------------
  await t.test('4. Estudiante no puede crear evento (403)', async () => {
    const res = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({
        titulo: 'Intento no autorizado',
        descripcion: 'Test',
        id_categoria: 1,
        lugar: 'Aula',
        fecha_inicio: new Date(Date.now() + 7 * 86400000).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 5 * 86400000).toISOString(),
        cupo_maximo: 10,
      });

    assert.equal(res.status, 403);
  });

  // ---------------------------------------------------------------------------
  // 5. Edición de evento por admin
  // ---------------------------------------------------------------------------
  await t.test('5. Admin edita el evento creado y recibe datos actualizados', async () => {
    assert.ok(idEventoCreado > 0, 'Necesita evento creado en paso anterior');

    const res = await request(app)
      .put(`/api/eventos/${idEventoCreado}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        titulo: `Festival de Arte Actualizado ${ts}`,
        descripcion: 'Descripción actualizada.',
        id_categoria: 1,
        lugar: 'Sala de Arte',
        fecha_inicio: new Date(Date.now() + 7 * 86400000).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 5 * 86400000).toISOString(),
        cupo_maximo: 50,
        es_abierto_otras_ie: false,
        es_destacado: false,
        estado: 'activo',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.evento.titulo, `Festival de Arte Actualizado ${ts}`);
    assert.equal(res.body.evento.cupo_maximo, 50);
    assert.equal(res.body.evento.lugar, 'Sala de Arte');
  });

  // ---------------------------------------------------------------------------
  // 6. Subida de afiche con imagen PNG válida
  // ---------------------------------------------------------------------------
  await t.test('6. Admin sube afiche PNG válido y se registra en imagen_evento', async () => {
    assert.ok(idEventoCreado > 0);

    const res = await request(app)
      .post(`/api/eventos/${idEventoCreado}/imagen`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        imagen: PNG_DATA_URI,
        nombre_archivo: 'afiche-test.png',
      });

    assert.equal(res.status, 201);
    assert.ok(res.body.url_imagen.includes('/uploads/eventos/'));

    // Verificar registro en la tabla imagen_evento
    const { rows } = await pool.query(
      'SELECT url FROM imagen_evento WHERE id_evento = $1',
      [idEventoCreado],
    );
    assert.ok(rows.length > 0, 'Debe existir registro en imagen_evento');
    assert.ok(rows[0].url.includes('/uploads/eventos/'));
  });

  // ---------------------------------------------------------------------------
  // 7. Rechazo de formato de imagen no permitido
  // ---------------------------------------------------------------------------
  await t.test('7. Subida de imagen con formato no válido devuelve 400', async () => {
    assert.ok(idEventoCreado > 0);

    const gifFalso = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

    const res = await request(app)
      .post(`/api/eventos/${idEventoCreado}/imagen`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        imagen: gifFalso,
        nombre_archivo: 'afiche.gif',
      });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.toLowerCase().includes('formato'));
  });

  // ---------------------------------------------------------------------------
  // 8. Eliminación de evento por admin
  // ---------------------------------------------------------------------------
  await t.test('8. Admin elimina el evento creado y recibe 204', async () => {
    assert.ok(idEventoCreado > 0);

    const res = await request(app)
      .delete(`/api/eventos/${idEventoCreado}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 204);

    // Verificar que ya no existe
    const resGet = await request(app).get(`/api/eventos/${idEventoCreado}`);
    assert.equal(resGet.status, 404);
  });

  // ---------------------------------------------------------------------------
  // 9. Eliminación de evento inexistente devuelve 404
  // ---------------------------------------------------------------------------
  await t.test('9. Eliminar evento inexistente devuelve 404', async () => {
    const res = await request(app)
      .delete('/api/eventos/999999')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 404);
  });
});
