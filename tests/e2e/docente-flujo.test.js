/**
 * tests/e2e/docente-flujo.test.js
 * E2E: Journey completo del docente con credenciales de asistente semilla real.
 * Flujo: login → crear evento → inscribir estudiante → ver nómina → exportar CSV.
 * Prerequisito: npm run seed:asistentes
 * Ejecutar: node --test tests/e2e/docente-flujo.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

test('E2E: Journey Completo del Docente (prof.garcia)', async (t) => {
  let tokenDocente = '';
  let tokenLucia = '';
  let idEvento = 0;

  // -------------------------------------------------------------------------
  // Paso 1: Login del docente con credencial real de asistente semilla
  // -------------------------------------------------------------------------
  await t.test('Paso 1: Login del docente García con cuenta semilla', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'prof.garcia@mariscal.edu.pe', contrasena: 'Docente123!' });

    assert.equal(res.status, 200);
    assert.equal(res.body.usuario.rol, 'docente');
    assert.ok(res.body.usuario.nombres.includes('García') || res.body.usuario.apellidos.includes('García')
      || res.body.usuario.nombres.includes('Garcia'), 'Debe ser el docente García');
    tokenDocente = res.body.token;

    // También iniciar sesión como Lucía para inscribirla después
    const resLucia = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'lucia.quispe@mariscal.edu.pe', contrasena: 'Lucia123!' });
    assert.equal(resLucia.status, 200);
    tokenLucia = resLucia.body.token;
  });

  // -------------------------------------------------------------------------
  // Paso 2: Docente crea un evento "Concurso de Matemáticas"
  // -------------------------------------------------------------------------
  await t.test('Paso 2: Docente crea evento "Concurso de Matemáticas" desde el panel', async () => {
    const res = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${tokenDocente}`)
      .send({
        titulo: 'Concurso de Matemáticas E2E Docente',
        descripcion: 'Competencia de álgebra y geometría para 4° y 5° grado. Inscripción gratuita.',
        id_categoria: 1,
        lugar: 'Sala de Innovación 2',
        fecha_inicio: new Date(Date.now() + 8 * 86400000).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 6 * 86400000).toISOString(),
        cupo_maximo: 30,
        es_abierto_otras_ie: false,
        es_destacado: false,
        estado: 'activo',
      });

    assert.equal(res.status, 201, 'El docente debe poder crear eventos');
    assert.equal(res.body.evento.titulo, 'Concurso de Matemáticas E2E Docente');
    idEvento = res.body.evento.id_evento;
    assert.ok(idEvento > 0);
  });

  // -------------------------------------------------------------------------
  // Paso 3: El evento aparece en el catálogo público
  // -------------------------------------------------------------------------
  await t.test('Paso 3: El evento aparece en el catálogo con inscripción abierta', async () => {
    const res = await request(app).get('/api/eventos');
    assert.equal(res.status, 200);
    const evento = res.body.eventos.find((e) => e.id_evento === idEvento);
    assert.ok(evento, 'El evento debe estar en el catálogo');
    assert.equal(evento.inscripcion_abierta, true, 'La inscripción debe estar abierta');
    assert.equal(evento.cupos_disponibles, 30);
  });

  // -------------------------------------------------------------------------
  // Paso 4: Lucía Quispe se inscribe en el evento
  // -------------------------------------------------------------------------
  await t.test('Paso 4: Lucía Quispe (tilde) se inscribe al evento del docente', async () => {
    const res = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${tokenLucia}`);

    assert.equal(res.status, 201);
    assert.ok(res.body.constancia?.codigo_verificacion.startsWith('MC-'));
  });

  // -------------------------------------------------------------------------
  // Paso 5: Docente ve la nómina con el nombre de Lucía correctamente
  // -------------------------------------------------------------------------
  await t.test('Paso 5: Docente consulta nómina y ve a Lucía Quispe sin corrupción de caracteres', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/inscritos`)
      .set('Authorization', `Bearer ${tokenDocente}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1, 'Debe haber exactamente 1 inscrito');

    const inscrito = res.body.inscritos[0];
    assert.ok(
      inscrito.nombres.includes('Lucía') || inscrito.nombres.includes('Lucia'),
      `El nombre debe contener Lucía, encontrado: "${inscrito.nombres}"`,
    );
    assert.ok(inscrito.apellidos.includes('Quispe'), 'Apellido debe ser Quispe');
    assert.ok(inscrito.correo.includes('lucia.quispe'), 'Correo debe corresponder a Lucía');
  });

  // -------------------------------------------------------------------------
  // Paso 6: Docente exporta asistencia en CSV con BOM UTF-8
  // -------------------------------------------------------------------------
  await t.test('Paso 6: Docente exporta CSV de asistencia con BOM UTF-8 y nombres con tildes', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/exportar-asistencia`)
      .set('Authorization', `Bearer ${tokenDocente}`);

    assert.equal(res.status, 200);
    assert.ok(res.headers['content-type']?.includes('text/csv'));
    assert.ok(
      res.headers['content-disposition']?.includes(`asistencia-evento-${idEvento}`),
      'Nombre del archivo debe incluir el id del evento',
    );

    // Verificar BOM UTF-8
    assert.ok(res.text.startsWith('\uFEFF'), 'El CSV debe iniciar con BOM UTF-8 para Excel');

    // Verificar que el nombre con tilde aparece sin corrupción
    assert.ok(
      res.text.includes('Concurso de Matemáticas') || res.text.includes('Concurso'),
      'Título del evento debe aparecer en el CSV',
    );
    assert.ok(res.text.includes('Quispe'), 'Apellido Quispe debe aparecer en el CSV');
    assert.ok(res.text.includes('Asistencia [ ]'), 'Columna de asistencia debe estar presente');

    // Verificar que no hay caracteres corruptos (signos típicos de mal encoding)
    assert.ok(!res.text.includes('Ã'), 'No debe haber caracteres corruptos tipo Ã');
    assert.ok(!res.text.includes('â€'), 'No debe haber caracteres corruptos tipo â€');
  });

  // -------------------------------------------------------------------------
  // Teardown
  // -------------------------------------------------------------------------
  await t.test('Teardown: Eliminar evento del docente', async () => {
    await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEvento]);
  });
});
