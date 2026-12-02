import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../server/app.js';
import { pool } from '../server/db.js';

test('RF-014: Adjuntar imágenes o afiches promocionales', async (t) => {
  let adminToken = '';
  let studentToken = '';
  let idEventoPrueba = 0;

  await t.test('Setup: Autenticación y creación de evento de prueba', async () => {
    const resAdmin = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@mariscal.edu.pe', contrasena: 'Admin123!' });
    assert.equal(resAdmin.status, 200);
    adminToken = resAdmin.body.token;

    const resEst = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });
    assert.equal(resEst.status, 200);
    studentToken = resEst.body.token;

    const hoy = new Date();
    const manana = new Date(hoy.getTime() + 24 * 60 * 60 * 1000);
    const pasado = new Date(hoy.getTime() + 48 * 60 * 60 * 1000);

    const resEv = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        titulo: 'Feria de Ciencias con Afiche',
        descripcion: 'Evento escolar de prueba para validar afiches',
        id_categoria: 1,
        lugar: 'Laboratorio de Química',
        fecha_inicio: manana.toISOString(),
        fecha_fin: pasado.toISOString(),
        fecha_limite_inscripcion: hoy.toISOString(),
        cupo_maximo: 25,
      });

    assert.equal(resEv.status, 201);
    assert.ok(resEv.body.evento.id_evento);
    idEventoPrueba = resEv.body.evento.id_evento;
  });

  await t.test('Admin puede subir un afiche promocional válido (PNG) de tamaño < 5MB', async () => {
    // 1x1 transparent PNG en Base64
    const validPngBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    const res = await request(app)
      .post(`/api/eventos/${idEventoPrueba}/imagen`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        imagen: validPngBase64,
        nombre_archivo: 'afiche-ciencias.png',
      });

    assert.equal(res.status, 201);
    assert.ok(res.body.url_imagen);
    assert.match(res.body.url_imagen, /^\/uploads\/eventos\/afiche-/);
    assert.ok(res.body.evento);
    assert.equal(res.body.evento.url_imagen, res.body.url_imagen);

    // Verificar que GET /api/eventos expone url_imagen
    const resGet = await request(app).get(`/api/eventos/${idEventoPrueba}`);
    assert.equal(resGet.status, 200);
    assert.equal(resGet.body.evento.url_imagen, res.body.url_imagen);
  });

  await t.test('Rechaza archivo que supera los 5 MB', async () => {
    // Generar buffer de más de 5 MB (5.1 MB)
    const bigBuffer = Buffer.alloc(5.1 * 1024 * 1024, 'a');
    const bigBase64 = `data:image/jpeg;base64,${bigBuffer.toString('base64')}`;

    const res = await request(app)
      .post(`/api/eventos/${idEventoPrueba}/imagen`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        imagen: bigBase64,
        nombre_archivo: 'pesado.jpg',
      });

    assert.equal(res.status, 400);
    assert.match(res.body.error, /excede el tamaño máximo permitido de 5 MB/i);
  });

  await t.test('Rechaza archivo con formato o extensión no permitida', async () => {
    const invalidBase64 = `data:application/pdf;base64,${Buffer.from('documento').toString('base64')}`;

    const res = await request(app)
      .post(`/api/eventos/${idEventoPrueba}/imagen`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        imagen: invalidBase64,
        nombre_archivo: 'manual.pdf',
      });

    assert.equal(res.status, 400);
    assert.match(res.body.error, /Formato no permitido/i);
  });

  await t.test('Estudiante no puede subir afiches (403 Forbidden)', async () => {
    const validPngBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    const res = await request(app)
      .post(`/api/eventos/${idEventoPrueba}/imagen`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        imagen: validPngBase64,
        nombre_archivo: 'hack.png',
      });

    assert.equal(res.status, 403);
  });

  await t.test('Cleanup: Eliminar evento de prueba', async () => {
    if (idEventoPrueba) {
      await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEventoPrueba]);
    }
  });
});
