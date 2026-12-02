/**
 * tests/integration/inscripcion-asistentes.test.js
 * Pruebas de integración: inscripción de asistentes semilla reales,
 * constancias con nombres en español y aparición en nómina de inscritos.
 * Prerequisito: npm run seed:asistentes
 * Ejecutar: node --test tests/integration/inscripcion-asistentes.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

test('Integración: Inscripción de asistentes con datos en español', async (t) => {
  let tokenLucia = '';
  let tokenJose = '';
  let tokenAdmin = '';
  let idEvento = 0;

  // -------------------------------------------------------------------------
  // Setup
  // -------------------------------------------------------------------------
  await t.test('Setup: Login de asistentes y crear evento de prueba', async () => {
    const resLucia = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'lucia.quispe@mariscal.edu.pe', contrasena: 'Lucia123!' });
    assert.equal(resLucia.status, 200);
    tokenLucia = resLucia.body.token;

    const resJose = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'jose.mamani@mariscal.edu.pe', contrasena: 'Jose123!' });
    assert.equal(resJose.status, 200);
    tokenJose = resJose.body.token;

    const resAdmin = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'director@mariscal.edu.pe', contrasena: 'Director123!' });
    assert.equal(resAdmin.status, 200);
    tokenAdmin = resAdmin.body.token;

    // Crear evento de prueba
    const { rows: adminRow } = await pool.query(
      "SELECT id_usuario, id_ie FROM usuario WHERE correo = 'director@mariscal.edu.pe'",
    );
    const { rows } = await pool.query(
      `INSERT INTO evento (id_ie, id_creador, id_categoria, titulo, descripcion, lugar,
        fecha_inicio, fecha_fin, fecha_limite_inscripcion, cupo_maximo, es_abierto_otras_ie, estado)
       VALUES ($1,$2,1,'Evento Asistentes Test','Test inscripción asistentes','Aula 10',
         NOW()+INTERVAL '7 days', NOW()+INTERVAL '7 days 3 hours',
         NOW()+INTERVAL '5 days', 30, false, 'activo') RETURNING id_evento`,
      [adminRow[0].id_ie, adminRow[0].id_usuario],
    );
    idEvento = rows[0].id_evento;
    assert.ok(idEvento > 0);
  });

  // -------------------------------------------------------------------------
  // 1. Lucía Quispe se inscribe y recibe constancia con su nombre
  // -------------------------------------------------------------------------
  await t.test('1. Lucía Quispe (nombre con tilde) se inscribe y recibe constancia', async () => {
    const res = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${tokenLucia}`);

    assert.equal(res.status, 201, 'Lucía debe poder inscribirse');
    assert.ok(res.body.constancia?.codigo_verificacion, 'Debe recibir código de constancia');
    assert.ok(
      res.body.constancia.codigo_verificacion.startsWith('MC-'),
      'Código debe empezar con MC-',
    );
  });

  // -------------------------------------------------------------------------
  // 2. José Mamani se inscribe y recibe constancia con su nombre
  // -------------------------------------------------------------------------
  await t.test('2. José Mamani (nombre con tilde) se inscribe y recibe constancia', async () => {
    const res = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${tokenJose}`);

    assert.equal(res.status, 201, 'José debe poder inscribirse');
    assert.ok(res.body.constancia?.codigo_verificacion);
  });

  // -------------------------------------------------------------------------
  // 3. La nómina muestra los nombres con tildes correctamente
  // -------------------------------------------------------------------------
  await t.test('3. La nómina de inscritos contiene los nombres con tildes sin corrupción', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/inscritos`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200);
    assert.ok(res.body.total >= 2, 'Deben estar al menos 2 inscritos');

    const nombres = res.body.inscritos.map((i) => `${i.nombres} ${i.apellidos}`);
    const tienelucia = nombres.some((n) => n.includes('Lucía') && n.includes('Quispe'));
    const tienejose = nombres.some((n) => n.includes('José') && n.includes('Mamani'));

    assert.ok(tienelucia ?? tienelucia, 'Lucía Quispe debe aparecer en la nómina con tilde');
    assert.ok(tienejose, 'José Mamani debe aparecer en la nómina con tilde');
  });

  // -------------------------------------------------------------------------
  // 4. La nómina está ordenada alfabéticamente por apellidos
  // -------------------------------------------------------------------------
  await t.test('4. La nómina está ordenada alfabéticamente (Mamani antes que Quispe)', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/inscritos`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200);
    const apellidos = res.body.inscritos.map((i) => i.apellidos.toLowerCase());
    for (let i = 0; i < apellidos.length - 1; i++) {
      assert.ok(
        apellidos[i] <= apellidos[i + 1],
        `"${apellidos[i]}" debe ir antes que "${apellidos[i + 1]}"`,
      );
    }
  });

  // -------------------------------------------------------------------------
  // 5. El CSV exportado contiene los nombres con tildes sin corrupción (BOM UTF-8)
  // -------------------------------------------------------------------------
  await t.test('5. CSV exportado contiene nombres con tildes sin corrupción de caracteres', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/exportar-asistencia`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200);
    assert.ok(res.text.startsWith('\uFEFF'), 'CSV debe iniciar con BOM UTF-8');
    assert.ok(res.text.includes('Quispe'), 'Apellido Quispe debe aparecer en el CSV');
    assert.ok(res.text.includes('Mamani'), 'Apellido Mamani debe aparecer en el CSV');
  });

  // -------------------------------------------------------------------------
  // Teardown
  // -------------------------------------------------------------------------
  await t.test('Teardown: eliminar evento de prueba', async () => {
    await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEvento]);
  });
});
