/**
 * tests/e2e/estudiante-flujo.test.js
 * E2E: Journey completo del estudiante institucional.
 * Flujo: inicio de sesión -> búsqueda en catálogo -> reserva de vacante
 *        -> confirmación con constancia -> cancelación y liberación de cupo.
 * Ejecutar: node --test tests/e2e/estudiante-flujo.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

test('E2E: Journey Completo del Estudiante Institucional', async (t) => {
  const ts = Date.now();
  let token = '';
  let usuario = null;
  let idEvento = 0;
  let idInscripcion = 0;
  let codigoConstancia = '';

  // ---------------------------------------------------------------------------
  // Paso 1: Inicio de sesión
  // ---------------------------------------------------------------------------
  await t.test('Paso 1: Inicio de sesión con cuenta institucional', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });

    assert.equal(res.status, 200, 'El login debe responder 200');
    assert.ok(res.body.token, 'Debe recibir un token JWT');
    assert.equal(res.body.usuario.rol, 'estudiante');
    token = res.body.token;
    usuario = res.body.usuario;
  });

  // ---------------------------------------------------------------------------
  // Paso 2: Preparar evento y buscar en catálogo
  // ---------------------------------------------------------------------------
  await t.test('Paso 2: Buscar evento disponible en el catálogo', async () => {
    // Crear evento de prueba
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
        1, $1, 1, 'Concurso Literario E2E ${ts}', 'Certamen de poesía escolar.',
        'Biblioteca',
        NOW() + INTERVAL '7 days',
        NOW() + INTERVAL '7 days 3 hours',
        NOW() + INTERVAL '5 days',
        20, false, 'activo'
      ) RETURNING id_evento`,
      [idAdmin],
    );
    idEvento = rows[0].id_evento;

    // Consultar catálogo público
    const res = await request(app).get('/api/eventos');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.eventos));
    const encontrado = res.body.eventos.find((e) => e.id_evento === idEvento);
    assert.ok(encontrado, 'El evento debe aparecer en el catálogo');
    assert.ok(encontrado.inscripcion_abierta, 'El evento debe tener inscripción abierta');
    assert.ok(encontrado.cupos_disponibles > 0, 'Debe tener cupos disponibles');
  });

  // ---------------------------------------------------------------------------
  // Paso 3: Reservar vacante
  // ---------------------------------------------------------------------------
  await t.test('Paso 3: Reservar vacante en el evento', async () => {
    const res = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 201, 'La inscripción debe confirmar con 201');
    assert.ok(res.body.constancia, 'Debe incluir la constancia');
    assert.ok(res.body.constancia.codigo_verificacion, 'La constancia debe tener código');
    codigoConstancia = res.body.constancia.codigo_verificacion;
  });

  // ---------------------------------------------------------------------------
  // Paso 4: Confirmar inscripción con constancia oficial
  // ---------------------------------------------------------------------------
  await t.test('Paso 4: Verificar constancia oficial en Mis Inscripciones', async () => {
    // Verificar en la lista de inscripciones del estudiante
    const resMis = await request(app)
      .get('/api/mis-inscripciones')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(resMis.status, 200);
    const miInscripcion = resMis.body.inscripciones.find(
      (i) => i.id_evento === idEvento && i.estado === 'confirmada',
    );
    assert.ok(miInscripcion, 'La inscripción debe aparecer en Mis Inscripciones');
    idInscripcion = miInscripcion.id_inscripcion;

    // Obtener constancia directamente
    const resConst = await request(app)
      .get(`/api/inscripciones/${idInscripcion}/constancia`)
      .set('Authorization', `Bearer ${token}`);

    assert.equal(resConst.status, 200);
    assert.equal(resConst.body.constancia.codigo_verificacion, codigoConstancia);
  });

  // ---------------------------------------------------------------------------
  // Paso 5: Verificar cupo ocupado en el catálogo
  // ---------------------------------------------------------------------------
  await t.test('Paso 5: El catálogo refleja el cupo ocupado tras la inscripción', async () => {
    const res = await request(app).get(`/api/eventos/${idEvento}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.evento.cupos_ocupados, 1, 'Debe haber 1 cupo ocupado');
    assert.equal(res.body.evento.cupos_disponibles, 19, 'Deben quedar 19 cupos disponibles');
  });

  // ---------------------------------------------------------------------------
  // Paso 6: Cancelar inscripción
  // ---------------------------------------------------------------------------
  await t.test('Paso 6: Cancelar inscripción antes del plazo límite', async () => {
    const res = await request(app)
      .delete(`/api/inscripciones/${idInscripcion}`)
      .set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200, 'La cancelación debe responder 200');
  });

  // ---------------------------------------------------------------------------
  // Paso 7: Verificar liberación de cupo en tiempo real
  // ---------------------------------------------------------------------------
  await t.test('Paso 7: El cupo se libera inmediatamente tras la cancelación', async () => {
    const res = await request(app).get(`/api/eventos/${idEvento}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.evento.cupos_ocupados, 0, 'El cupo debe haberse liberado');
    assert.equal(res.body.evento.cupos_disponibles, 20, 'Deben estar disponibles los 20 cupos');
  });

  // ---------------------------------------------------------------------------
  // Teardown
  // ---------------------------------------------------------------------------
  await t.test('Teardown: Eliminar evento de prueba', async () => {
    await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEvento]);
  });
});
