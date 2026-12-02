import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

test('Integración: Autenticación y Registro de Estudiantes (PostgreSQL)', async (t) => {
  const ts = Date.now();
  let eventoAbiertoId = 0;
  let usuarioCreadoId = 0;
  let usuarioExternoId = 0;

  await t.test('Setup: Crear evento abierto para prueba de externos', async () => {
    const { rows: adminRows } = await pool.query(
      "SELECT id_usuario FROM usuario WHERE correo = 'admin@mariscal.edu.pe'",
    );
    const idAdmin = adminRows[0]?.id_usuario || 1;

    const { rows: eventoRows } = await pool.query(
      `INSERT INTO evento (
        id_ie, id_creador, id_categoria, titulo, descripcion, lugar,
        fecha_inicio, fecha_fin, fecha_limite_inscripcion, cupo_maximo,
        es_abierto_otras_ie, estado
      ) VALUES (
        1, $1, 1, 'Olimpiada Interescolar Abierta ${ts}',
        'Competencia interescolar para estudiantes de diversas instituciones.',
        'Auditorio Principal',
        NOW() + INTERVAL '10 days',
        NOW() + INTERVAL '10 days 4 hours',
        NOW() + INTERVAL '8 days',
        60, true, 'activo'
      ) RETURNING id_evento`,
      [idAdmin],
    );
    eventoAbiertoId = eventoRows[0].id_evento;
    assert.ok(eventoAbiertoId > 0);
  });

  await t.test('1. Login exitoso de estudiante con cuenta institucional', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.equal(res.body.usuario.rol, 'estudiante');
    assert.equal(res.body.usuario.correo, 'estudiante@mariscal.edu.pe');
  });

  await t.test('2. Normalización de mayúsculas en el correo durante el login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'Estudiante@Mariscal.edu.pe', contrasena: 'Estudiante123!' });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  await t.test('3. Login fallido con contraseña incorrecta devuelve 401 y mensaje descriptivo', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'ClaveErronea123!' });

    assert.equal(res.status, 401);
    assert.ok(res.body.error.includes('Credenciales inválidas'));
  });

  await t.test('4. Login fallido con correo no registrado devuelve 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: `no_existe_${ts}@mariscal.edu.pe`, contrasena: 'Cualquiera123!' });

    assert.equal(res.status, 401);
    assert.ok(res.body.error.includes('Credenciales inválidas'));
  });

  await t.test('5. Registro directo de estudiante institucional (@mariscal.edu.pe)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Estudiante',
        apellidos: 'Institucional',
        correo: `alumno_${ts}@mariscal.edu.pe`,
        contrasena: 'AlumnoClave123!',
        grado_seccion: '4.° B',
        acepta_privacidad: true,
      });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.usuario.rol, 'estudiante');
    assert.equal(res.body.usuario.grado_seccion, '4.° B');
    usuarioCreadoId = res.body.usuario.id_usuario;
  });

  await t.test('6. Rechazo de registro sin aceptar políticas de privacidad (400)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Prueba',
        apellidos: 'SinPrivacidad',
        correo: `sin_privacidad_${ts}@mariscal.edu.pe`,
        contrasena: 'Clave123!',
        acepta_privacidad: false,
      });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.includes('políticas de privacidad'));
  });

  await t.test('7. Rechazo de correo duplicado con 409 Conflict', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Duplicado',
        apellidos: 'Test',
        correo: 'estudiante@mariscal.edu.pe',
        contrasena: 'Clave123!',
        acepta_privacidad: true,
      });

    assert.equal(res.status, 409);
    assert.ok(res.body.error.includes('registrado'));
  });

  await t.test('8. Registro de estudiante externo con evento abierto y colegio de origen', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Valeria',
        apellidos: 'Mendoza',
        correo: `valeria_${ts}@colegio-externo.edu.pe`,
        contrasena: 'Valeria123!',
        institucion: 'Colegio San Juan Bautista',
        id_evento: eventoAbiertoId,
        acepta_privacidad: true,
      });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.usuario.rol, 'estudiante');
    usuarioExternoId = res.body.usuario.id_usuario;
  });

  await t.test('9. Rechazo de registro de estudiante externo sin seleccionar evento abierto (400)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Pedro',
        apellidos: 'SinEvento',
        correo: `pedro_${ts}@gmail.com`,
        contrasena: 'Pedro123!',
        institucion: 'Colegio Externo',
        acepta_privacidad: true,
      });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.includes('evento escolar abierto'));
  });

  await t.test('Limpieza final de datos de integración', async () => {
    if (eventoAbiertoId) {
      await pool.query('DELETE FROM inscripcion WHERE id_evento = $1', [eventoAbiertoId]);
      await pool.query('DELETE FROM evento WHERE id_evento = $1', [eventoAbiertoId]);
    }
    if (usuarioCreadoId) {
      await pool.query('DELETE FROM usuario WHERE id_usuario = $1', [usuarioCreadoId]);
    }
    if (usuarioExternoId) {
      await pool.query('DELETE FROM usuario WHERE id_usuario = $1', [usuarioExternoId]);
    }
  });
});

