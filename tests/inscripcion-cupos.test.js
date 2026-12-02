import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../server/app.js';
import { pool } from '../server/db.js';
import { calcularCupos } from '../server/routes/eventos.js';

test('Inscripción y Control de Cupos en Tiempo Real (Spec: eventos-escolares)', async (t) => {
  let adminToken = '';
  let student1Token = '';
  let student2Token = '';
  let student1Id = 0;
  let student2Id = 0;
  let eventoConcurrenciaId = 0;
  let eventoFechaVencidaId = 0;
  let eventoNormalId = 0;
  let inscripcionStudent1Id = 0;

  // Setup: autenticar admin y 2 estudiantes
  await t.test('Setup: autenticación de usuarios de prueba', async () => {
    // Admin login
    const resAdmin = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@mariscal.edu.pe', contrasena: 'Admin123!' });
    assert.equal(resAdmin.status, 200);
    adminToken = resAdmin.body.token;

    // Estudiante 1 login
    const resEst1 = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });
    assert.equal(resEst1.status, 200);
    student1Token = resEst1.body.token;
    student1Id = resEst1.body.usuario.id_usuario;

    // Estudiante 2 registro (externo/secundario)
    const timestamp = Date.now();
    const resEst2 = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Estudiante Dos',
        apellidos: 'Competidor',
        correo: `estudiante2_${timestamp}@mariscal.edu.pe`,
        contrasena: 'Estudiante123!',
        institucion: 'Colegio Mariscal Cáceres',
        acepta_privacidad: true,
      });
    assert.equal(resEst2.status, 201);
    student2Token = resEst2.body.token;
    student2Id = resEst2.body.usuario.id_usuario;
  });

  // Tarea 1.1: Cálculo y disponibilidad de cupos en GET /api/eventos y GET /api/eventos/:id
  await t.test('1.1 Cálculo y exposición de cupos en GET /api/eventos y /api/eventos/:id', async () => {
    const resList = await request(app).get('/api/eventos');
    assert.equal(resList.status, 200);
    assert.ok(Array.isArray(resList.body.eventos));
    assert.ok(resList.body.eventos.length > 0);

    const primerEvento = resList.body.eventos[0];
    assert.ok('cupos_ocupados' in primerEvento);
    assert.ok('cupos_disponibles' in primerEvento);
    assert.equal(
      primerEvento.cupos_disponibles,
      primerEvento.cupo_maximo - primerEvento.cupos_ocupados,
    );

    const resSingle = await request(app).get(`/api/eventos/${primerEvento.id_evento}`);
    assert.equal(resSingle.status, 200);
    assert.equal(resSingle.body.evento.cupos_ocupados, primerEvento.cupos_ocupados);
    assert.equal(resSingle.body.evento.cupos_disponibles, primerEvento.cupos_disponibles);

    // Verificar función exportada calcularCupos
    const calc = await calcularCupos(primerEvento.id_evento);
    assert.ok(calc);
    assert.equal(calc.cupos_ocupados, primerEvento.cupos_ocupados);
    assert.equal(calc.cupos_disponibles, primerEvento.cupos_disponibles);
  });

  // Tarea 1.2: Inscripción en transacción con FOR UPDATE, conteo baja en uno
  await t.test('1.2 Inscripción exitosa con cupo libre y decremento de cupos disponibles', async () => {
    // Crear evento de prueba con cupo 5
    const resNuevo = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        titulo: 'Taller de Oratoria y Debate',
        descripcion: 'Taller intensivo para desarrollar habilidades de argumentación.',
        id_categoria: 1,
        lugar: 'Auditorio Principal',
        fecha_inicio: new Date(Date.now() + 86400000 * 7).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 86400000 * 5).toISOString(),
        cupo_maximo: 5,
        es_abierto_otras_ie: true,
        estado: 'activo',
      });
    assert.equal(resNuevo.status, 201);
    eventoNormalId = resNuevo.body.evento.id_evento;

    const antes = await request(app).get(`/api/eventos/${eventoNormalId}`);
    assert.equal(antes.body.evento.cupos_disponibles, 5);
    assert.equal(antes.body.evento.cupos_ocupados, 0);

    const resInsc = await request(app)
      .post(`/api/eventos/${eventoNormalId}/inscripciones`)
      .set('Authorization', `Bearer ${student1Token}`);

    assert.equal(resInsc.status, 201);
    assert.equal(resInsc.body.evento.cupos_disponibles, 4);
    assert.equal(resInsc.body.evento.cupos_ocupados, 1);
  });

  // Tarea 1.3: Prevención de duplicados con 409 y mensaje "ya estás inscrito"
  await t.test('1.3 Intento duplicado rechazado con 409 "Ya estás inscrito en este evento"', async () => {
    const resDup = await request(app)
      .post(`/api/eventos/${eventoNormalId}/inscripciones`)
      .set('Authorization', `Bearer ${student1Token}`);

    assert.equal(resDup.status, 409);
    assert.match(resDup.body.error, /ya estás inscrito/i);
  });

  // Tarea 1.4: Rechazo por fecha límite vencida ("Inscripción cerrada") y por cupo lleno ("Sin cupos")
  await t.test('1.4 Rechazo de inscripción cuando la fecha límite venció ("Inscripción cerrada")', async () => {
    const { rows } = await pool.query(
      `INSERT INTO evento
         (id_categoria, id_creador, id_ie, titulo, descripcion, lugar,
          fecha_inicio, fecha_limite_inscripcion, cupo_maximo, estado)
       VALUES (1, $1, 1, 'Evento con plazo vencido', 'Prueba', 'Patio',
               now() + interval '3 days', now() - interval '2 hours', 10, 'activo')
       RETURNING id_evento`,
      [student1Id],
    );
    eventoFechaVencidaId = rows[0].id_evento;

    const resVencido = await request(app)
      .post(`/api/eventos/${eventoFechaVencidaId}/inscripciones`)
      .set('Authorization', `Bearer ${student1Token}`);

    assert.equal(resVencido.status, 409);
    assert.match(resVencido.body.error, /Inscripción cerrada/i);
  });

  // Tarea 1.5: Cancelación voluntaria que libera vacante inmediatamente
  await t.test('1.5 DELETE /api/inscripciones/:id libera el cupo inmediatamente', async () => {
    // Obtener ID de inscripción del estudiante 1
    const resMis = await request(app)
      .get('/api/mis-inscripciones')
      .set('Authorization', `Bearer ${student1Token}`);
    assert.equal(resMis.status, 200);

    const insc = resMis.body.inscripciones.find((i) => i.id_evento === eventoNormalId && i.estado === 'confirmada');
    assert.ok(insc);
    inscripcionStudent1Id = insc.id_inscripcion;

    const resCancel = await request(app)
      .delete(`/api/inscripciones/${inscripcionStudent1Id}`)
      .set('Authorization', `Bearer ${student1Token}`);

    assert.equal(resCancel.status, 200);
    assert.equal(resCancel.body.evento.cupos_disponibles, 5);
    assert.equal(resCancel.body.evento.cupos_ocupados, 0);

    // Verificar en BD que quedó cancelada con fecha_cancelacion
    const { rows } = await pool.query(
      'SELECT estado, fecha_cancelacion FROM inscripcion WHERE id_inscripcion = $1',
      [inscripcionStudent1Id],
    );
    assert.equal(rows[0].estado, 'cancelada');
    assert.ok(rows[0].fecha_cancelacion);
  });

  // Tarea 1.6: GET /api/mis-inscripciones solo devuelve las del usuario del token
  await t.test('1.6 GET /api/mis-inscripciones devuelve solo las inscripciones del usuario autenticado', async () => {
    // Estudiante 2 se inscribe al evento normal
    const resInsc2 = await request(app)
      .post(`/api/eventos/${eventoNormalId}/inscripciones`)
      .set('Authorization', `Bearer ${student2Token}`);
    assert.equal(resInsc2.status, 201);

    const resMisEst1 = await request(app)
      .get('/api/mis-inscripciones')
      .set('Authorization', `Bearer ${student1Token}`);
    assert.equal(resMisEst1.status, 200);

    const resMisEst2 = await request(app)
      .get('/api/mis-inscripciones')
      .set('Authorization', `Bearer ${student2Token}`);
    assert.equal(resMisEst2.status, 200);

    // Estudiante 1 solo tiene la suya (que está cancelada)
    assert.ok(resMisEst1.body.inscripciones.every((i) => i.id_inscripcion !== undefined));
    // Estudiante 2 tiene su inscripción confirmada
    const est2Insc = resMisEst2.body.inscripciones.find((i) => i.id_evento === eventoNormalId);
    assert.ok(est2Insc);
    assert.equal(est2Insc.estado, 'confirmada');
    // Estudiante 1 no debe ver la de estudiante 2 como propia
    assert.ok(
      !resMisEst1.body.inscripciones.some(
        (i) => i.id_evento === eventoNormalId && i.estado === 'confirmada',
      ),
    );
  });

  // Tarea 1.7 & 3.1: Prueba de concurrencia: dos estudiantes al último cupo simultáneamente
  await t.test('1.7 y 3.1 Concurrencia: dos solicitudes simultáneas por el último cupo confirman solo una', async () => {
    // Crear evento con cupo exacto de 1
    const resNuevo = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        titulo: 'Taller Exclusivo de Astronomía (1 vacante)',
        descripcion: 'Observación con telescopio para un solo participante.',
        id_categoria: 4,
        lugar: 'Observatorio Escolar',
        fecha_inicio: new Date(Date.now() + 86400000 * 12).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 86400000 * 10).toISOString(),
        cupo_maximo: 1,
        es_abierto_otras_ie: true,
        estado: 'activo',
      });
    assert.equal(resNuevo.status, 201);
    eventoConcurrenciaId = resNuevo.body.evento.id_evento;

    // Disparar solicitudes concurrentes al mismo tiempo
    const [p1, p2] = await Promise.all([
      request(app)
        .post(`/api/eventos/${eventoConcurrenciaId}/inscripciones`)
        .set('Authorization', `Bearer ${student1Token}`),
      request(app)
        .post(`/api/eventos/${eventoConcurrenciaId}/inscripciones`)
        .set('Authorization', `Bearer ${student2Token}`),
    ]);

    const statuses = [p1.status, p2.status].sort();
    assert.deepEqual(
      statuses,
      [201, 409],
      `Se esperaba un 201 y un 409, pero se obtuvo [${p1.status}, ${p2.status}]`,
    );

    const fallida = p1.status === 409 ? p1 : p2;
    assert.match(fallida.body.error, /Sin cupos/i);

    // Verificar en BD que solo existe 1 inscripción confirmada
    const { rows: confirmadas } = await pool.query(
      `SELECT id_inscripcion, id_usuario, estado
         FROM inscripcion
        WHERE id_evento = $1 AND estado = 'confirmada'`,
      [eventoConcurrenciaId],
    );
    assert.equal(confirmadas.length, 1);

    // Verificar que el evento ahora reporta 0 disponibles
    const resCheck = await request(app).get(`/api/eventos/${eventoConcurrenciaId}`);
    assert.equal(resCheck.body.evento.cupos_disponibles, 0);
    assert.equal(resCheck.body.evento.cupos_ocupados, 1);
  });

  // Limpieza de datos creados en el test
  await t.test('Limpieza final', async () => {
    if (eventoConcurrenciaId) {
      await pool.query('DELETE FROM inscripcion WHERE id_evento = $1', [eventoConcurrenciaId]);
      await pool.query('DELETE FROM evento WHERE id_evento = $1', [eventoConcurrenciaId]);
    }
    if (eventoNormalId) {
      await pool.query('DELETE FROM constancia WHERE id_inscripcion IN (SELECT id_inscripcion FROM inscripcion WHERE id_evento = $1)', [eventoNormalId]);
      await pool.query('DELETE FROM notificacion WHERE id_evento = $1', [eventoNormalId]);
      await pool.query('DELETE FROM log_auditoria WHERE entidad_afectada = \'inscripcion\'');
      await pool.query('DELETE FROM inscripcion WHERE id_evento = $1', [eventoNormalId]);
      await pool.query('DELETE FROM evento WHERE id_evento = $1', [eventoNormalId]);
    }
    if (eventoFechaVencidaId) {
      await pool.query('DELETE FROM evento WHERE id_evento = $1', [eventoFechaVencidaId]);
    }
    if (student2Id) {
      await pool.query('DELETE FROM usuario WHERE id_usuario = $1', [student2Id]);
    }
  });
});
