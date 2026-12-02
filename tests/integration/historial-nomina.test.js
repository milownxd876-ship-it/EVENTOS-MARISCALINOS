/**
 * tests/integration/historial-nomina.test.js
 * Pruebas de integración: historial de eventos culminados y
 * acceso restringido a la nómina de inscritos por rol.
 * Ejecutar: node --test tests/integration/historial-nomina.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

test('Integración: Historial de Eventos y Nómina de Inscritos', async (t) => {
  const ts = Date.now();
  let tokenAdmin = '';
  let tokenDocente = '';
  let tokenEstudiante = '';
  let idEventoPasado = 0;

  // ---------------------------------------------------------------------------
  // Setup
  // ---------------------------------------------------------------------------
  await t.test('Setup: Login de roles y crear evento finalizado', async () => {
    const resAdmin = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@mariscal.edu.pe', contrasena: 'Admin123!' });
    assert.equal(resAdmin.status, 200);
    tokenAdmin = resAdmin.body.token;

    const resDoc = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'docente@mariscal.edu.pe', contrasena: 'Docente123!' });
    assert.equal(resDoc.status, 200);
    tokenDocente = resDoc.body.token;

    const resEst = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });
    assert.equal(resEst.status, 200);
    tokenEstudiante = resEst.body.token;

    // Crear evento con fecha pasada (ya finalizado)
    const { rows: adminRows } = await pool.query(
      "SELECT id_usuario FROM usuario WHERE correo = 'admin@mariscal.edu.pe'",
    );
    const idAdmin = adminRows[0].id_usuario;

    const { rows } = await pool.query(
      `INSERT INTO evento (
        id_ie, id_creador, id_categoria, titulo, descripcion, lugar,
        fecha_inicio, fecha_fin, fecha_limite_inscripcion, cupo_maximo,
        es_abierto_otras_ie, estado
      ) VALUES (
        1, $1, 1, 'Feria Científica ${ts}', 'Evento finalizado de prueba.',
        'Patio Central',
        NOW() - INTERVAL '10 days',
        NOW() - INTERVAL '9 days',
        NOW() - INTERVAL '11 days',
        30, false, 'finalizado'
      ) RETURNING id_evento`,
      [idAdmin],
    );
    idEventoPasado = rows[0].id_evento;
    assert.ok(idEventoPasado > 0);

    // Inscribir al estudiante en ese evento pasado directamente en BD
    const { rows: estRows } = await pool.query(
      "SELECT id_usuario FROM usuario WHERE correo = 'estudiante@mariscal.edu.pe'",
    );
    const idEst = estRows[0].id_usuario;
    await pool.query(
      `INSERT INTO inscripcion (id_usuario, id_evento, estado)
       VALUES ($1, $2, 'confirmada')`,
      [idEst, idEventoPasado],
    );
  });

  // ---------------------------------------------------------------------------
  // 1. Historial de eventos culminados visible para todos
  // ---------------------------------------------------------------------------
  await t.test('1. GET /api/eventos/historial devuelve eventos finalizados', async () => {
    const res = await request(app).get('/api/eventos/historial');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.eventos), 'La respuesta debe incluir arreglo de eventos');
    const encontrado = res.body.eventos.find((e) => e.id_evento === idEventoPasado);
    assert.ok(encontrado, 'El evento finalizado debe aparecer en el historial');
  });

  // ---------------------------------------------------------------------------
  // 2. Nómina de inscritos accesible para admin
  // ---------------------------------------------------------------------------
  await t.test('2. Admin puede ver la nómina completa de inscritos (200)', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEventoPasado}/inscritos`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.inscritos));
    assert.ok(res.body.total >= 1, 'Debe haber al menos 1 inscrito');
    // Verificar estructura de los datos
    const primero = res.body.inscritos[0];
    assert.ok(primero.nombres, 'Cada inscrito debe tener nombres');
    assert.ok(primero.apellidos, 'Cada inscrito debe tener apellidos');
    assert.ok(primero.correo, 'Cada inscrito debe tener correo');
  });

  // ---------------------------------------------------------------------------
  // 3. Nómina accesible para docente
  // ---------------------------------------------------------------------------
  await t.test('3. Docente puede ver la nómina de inscritos (200)', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEventoPasado}/inscritos`)
      .set('Authorization', `Bearer ${tokenDocente}`);

    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.inscritos));
  });

  // ---------------------------------------------------------------------------
  // 4. Nómina restringida para estudiante (403)
  // ---------------------------------------------------------------------------
  await t.test('4. Estudiante no puede acceder a la nómina de inscritos (403)', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEventoPasado}/inscritos`)
      .set('Authorization', `Bearer ${tokenEstudiante}`);

    assert.equal(res.status, 403);
  });

  // ---------------------------------------------------------------------------
  // 5. Nómina sin autenticación devuelve 401
  // ---------------------------------------------------------------------------
  await t.test('5. Sin autenticación no se puede acceder a la nómina (401)', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEventoPasado}/inscritos`);

    assert.equal(res.status, 401);
  });

  // ---------------------------------------------------------------------------
  // 6. Nómina ordenada alfabéticamente por apellidos
  // ---------------------------------------------------------------------------
  await t.test('6. La nómina está ordenada alfabéticamente por apellidos', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEventoPasado}/inscritos`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200);
    const inscritos = res.body.inscritos;
    if (inscritos.length > 1) {
      for (let i = 0; i < inscritos.length - 1; i++) {
        const a = inscritos[i].apellidos.toLowerCase();
        const b = inscritos[i + 1].apellidos.toLowerCase();
        assert.ok(a <= b, `"${a}" debe ir antes que "${b}" alfabéticamente`);
      }
    }
  });

  // ---------------------------------------------------------------------------
  // Teardown
  // ---------------------------------------------------------------------------
  await t.test('Teardown: Eliminar evento de prueba', async () => {
    await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEventoPasado]);
  });
});
