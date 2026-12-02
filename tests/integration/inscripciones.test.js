/**
 * tests/integration/inscripciones.test.js
 * Pruebas de integración: control de aforo, concurrencia FOR UPDATE,
 * cancelación de inscripción y emisión de constancias.
 * Ejecutar: node --test tests/integration/inscripciones.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

test('Integración: Inscripciones, Aforo y Constancias (PostgreSQL)', async (t) => {
  const ts = Date.now();
  let tokenAdmin = '';
  let tokenEstudiante = '';
  let tokenEstudiante2 = '';
  let idEvento = 0;
  let idInscripcion = 0;
  let idUsuario2 = 0;

  // ---------------------------------------------------------------------------
  // Setup
  // ---------------------------------------------------------------------------
  await t.test('Setup: Login de usuarios y crear evento con 1 cupo', async () => {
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

    // Crear segundo estudiante para prueba de concurrencia
    const resReg = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Segundo',
        apellidos: `Estudiante${ts}`,
        correo: `segundo_${ts}@mariscal.edu.pe`,
        contrasena: 'Segundo123!',
        grado_seccion: '3.° A',
        acepta_privacidad: true,
      });
    assert.equal(resReg.status, 201);
    tokenEstudiante2 = resReg.body.token;
    idUsuario2 = resReg.body.usuario.id_usuario;

    // Crear evento con solo 1 cupo para probar agotamiento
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
        1, $1, 1, 'Evento Concurrencia ${ts}', 'Prueba de cupos',
        'Sala de Pruebas',
        NOW() + INTERVAL '5 days',
        NOW() + INTERVAL '5 days 2 hours',
        NOW() + INTERVAL '3 days',
        1, false, 'activo'
      ) RETURNING id_evento`,
      [idAdmin],
    );
    idEvento = rows[0].id_evento;
    assert.ok(idEvento > 0);
  });

  // ---------------------------------------------------------------------------
  // 1. Inscripción exitosa y constancia generada
  // ---------------------------------------------------------------------------
  await t.test('1. Estudiante se inscribe con éxito y recibe constancia con código', async () => {
    const res = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${tokenEstudiante}`);

    assert.equal(res.status, 201);
    assert.ok(res.body.constancia, 'Debe incluir la constancia');
    assert.ok(res.body.constancia.codigo_verificacion, 'La constancia debe tener código de verificación');
    assert.ok(res.body.constancia.codigo_verificacion.startsWith('MC-'), 'El código debe empezar con MC-');

    // Guardar id_inscripcion para cancelación posterior
    const { rows } = await pool.query(
      "SELECT id_inscripcion FROM inscripcion WHERE id_evento = $1 AND estado = 'confirmada'",
      [idEvento],
    );
    assert.ok(rows.length > 0);
    idInscripcion = rows[0].id_inscripcion;
  });

  // ---------------------------------------------------------------------------
  // 2. Bloqueo del segundo estudiante: cupo agotado
  // ---------------------------------------------------------------------------
  await t.test('2. Segundo estudiante no puede inscribirse: cupo agotado (409)', async () => {
    const res = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${tokenEstudiante2}`);

    assert.equal(res.status, 409);
    assert.ok(
      res.body.error.toLowerCase().includes('cupo') ||
      res.body.error.toLowerCase().includes('sin cupos'),
      'El error debe mencionar cupos',
    );
  });

  // ---------------------------------------------------------------------------
  // 3. Inscripción duplicada rechazada
  // ---------------------------------------------------------------------------
  await t.test('3. Inscripción duplicada del mismo estudiante devuelve 409', async () => {
    const res = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${tokenEstudiante}`);

    assert.equal(res.status, 409);
    assert.ok(res.body.error.toLowerCase().includes('inscrito'));
  });

  // ---------------------------------------------------------------------------
  // 4. Cancelación libera el cupo
  // ---------------------------------------------------------------------------
  await t.test('4. Cancelar inscripción libera el cupo para otro estudiante', async () => {
    // Cancelar inscripción del primer estudiante
    const resCancel = await request(app)
      .delete(`/api/inscripciones/${idInscripcion}`)
      .set('Authorization', `Bearer ${tokenEstudiante}`);

    assert.equal(resCancel.status, 200);

    // Ahora el segundo estudiante puede inscribirse
    const resInsc = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${tokenEstudiante2}`);

    assert.equal(resInsc.status, 201, 'El segundo estudiante debe poder inscribirse tras la cancelación');
    assert.ok(resInsc.body.constancia?.codigo_verificacion);
  });

  // ---------------------------------------------------------------------------
  // 5. Concurrencia: dos peticiones simultáneas al último cupo
  // ---------------------------------------------------------------------------
  await t.test('5. Solo una inscripción gana cuando dos peticiones compiten por el último cupo', async () => {
    // Cancelar la inscripción del segundo estudiante para volver a tener 1 cupo libre
    const { rows: inscRows } = await pool.query(
      "SELECT id_inscripcion FROM inscripcion WHERE id_evento = $1 AND estado = 'confirmada'",
      [idEvento],
    );
    if (inscRows.length > 0) {
      await pool.query(
        "UPDATE inscripcion SET estado = 'cancelada' WHERE id_inscripcion = $1",
        [inscRows[0].id_inscripcion],
      );
    }

    // Lanzar dos peticiones simultáneas
    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/eventos/${idEvento}/inscripciones`)
        .set('Authorization', `Bearer ${tokenEstudiante}`),
      request(app)
        .post(`/api/eventos/${idEvento}/inscripciones`)
        .set('Authorization', `Bearer ${tokenEstudiante2}`),
    ]);

    const statusCodes = [res1.status, res2.status].sort();
    // Exactamente uno confirma (201) y el otro falla (409)
    assert.deepEqual(statusCodes, [201, 409], 'Uno confirma y el otro falla por cupo agotado');
  });

  // ---------------------------------------------------------------------------
  // 6. Verificar constancia por endpoint
  // ---------------------------------------------------------------------------
  await t.test('6. Estudiante puede obtener su constancia por id de inscripción', async () => {
    const { rows } = await pool.query(
      "SELECT id_inscripcion FROM inscripcion WHERE id_evento = $1 AND estado = 'confirmada'",
      [idEvento],
    );
    assert.ok(rows.length > 0, 'Debe existir una inscripción confirmada');

    // Determinar qué token tiene la inscripción activa
    const idInsc = rows[0].id_inscripcion;
    const { rows: uRows } = await pool.query(
      'SELECT u.correo FROM inscripcion i JOIN usuario u ON u.id_usuario = i.id_usuario WHERE i.id_inscripcion = $1',
      [idInsc],
    );
    const esEstudiante1 = uRows[0].correo === 'estudiante@mariscal.edu.pe';
    const tokenActivo = esEstudiante1 ? tokenEstudiante : tokenEstudiante2;

    const res = await request(app)
      .get(`/api/inscripciones/${idInsc}/constancia`)
      .set('Authorization', `Bearer ${tokenActivo}`);

    assert.equal(res.status, 200);
    assert.ok(res.body.constancia?.codigo_verificacion);
  });

  // ---------------------------------------------------------------------------
  // Teardown
  // ---------------------------------------------------------------------------
  await t.test('Teardown: Limpiar evento y usuario temporal', async () => {
    await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEvento]);
    if (idUsuario2) {
      await pool.query('DELETE FROM log_auditoria WHERE id_usuario = $1', [idUsuario2]);
      await pool.query('DELETE FROM notificacion WHERE id_usuario = $1', [idUsuario2]);
      await pool.query('DELETE FROM usuario WHERE id_usuario = $1', [idUsuario2]);
    }
  });
});
