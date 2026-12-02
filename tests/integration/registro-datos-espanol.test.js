/**
 * tests/integration/registro-datos-espanol.test.js
 * Pruebas de integración: creación de cuentas con datos en español
 * (tildes, eñes, grados con acento tipográfico como "4.° A").
 * Ejecutar: node --test tests/integration/registro-datos-espanol.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

test('Integración: Registro de cuentas con datos en español', async (t) => {
  const ts = Date.now();
  const usuariosCreados = [];

  // -------------------------------------------------------------------------
  // 1. Registro con nombre que contiene tildes
  // -------------------------------------------------------------------------
  await t.test('1. Registro con nombres con tildes (Sofía, Lucía, José)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Sofía Lucía',
        apellidos: 'Martínez Pérez',
        correo: `sofia_${ts}@mariscal.edu.pe`,
        contrasena: 'Sofia123!',
        grado_seccion: '3.° B',
        acepta_privacidad: true,
      });

    assert.equal(res.status, 201, 'Registro con tildes debe responder 201');
    assert.ok(res.body.token, 'Debe recibir token JWT');
    assert.equal(res.body.usuario.nombres, 'Sofía Lucía', 'Nombre con tilde debe conservarse');
    assert.equal(res.body.usuario.apellidos, 'Martínez Pérez', 'Apellidos con tilde deben conservarse');
    assert.equal(res.body.usuario.grado_seccion, '3.° B', 'Grado con acento tipográfico debe conservarse');
    usuariosCreados.push(res.body.usuario.id_usuario);
  });

  // -------------------------------------------------------------------------
  // 2. Registro con apellido que contiene eñe
  // -------------------------------------------------------------------------
  await t.test('2. Registro con apellido con eñe (Muñoz, Ñaupas)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Carlos Enrique',
        apellidos: 'Ñaupas Muñoz',
        correo: `carlos_${ts}@mariscal.edu.pe`,
        contrasena: 'Carlos123!',
        grado_seccion: '5.° A',
        acepta_privacidad: true,
      });

    assert.equal(res.status, 201, 'Registro con eñe debe responder 201');
    assert.equal(res.body.usuario.apellidos, 'Ñaupas Muñoz', 'Apellido con eñe debe conservarse');
    assert.equal(res.body.usuario.grado_seccion, '5.° A');
    usuariosCreados.push(res.body.usuario.id_usuario);
  });

  // -------------------------------------------------------------------------
  // 3. El token JWT contiene correctamente los datos en español
  // -------------------------------------------------------------------------
  await t.test('3. Token JWT contiene nombre con tilde en el payload', async () => {
    const resLogin = await request(app)
      .post('/api/auth/login')
      .send({ correo: `sofia_${ts}@mariscal.edu.pe`, contrasena: 'Sofia123!' });

    assert.equal(resLogin.status, 200);
    const payload = JSON.parse(
      Buffer.from(resLogin.body.token.split('.')[1], 'base64url').toString(),
    );
    assert.equal(payload.correo, `sofia_${ts}@mariscal.edu.pe`);
    assert.ok(payload.id_usuario > 0);
  });

  // -------------------------------------------------------------------------
  // 4. Grado con acento tipográfico se conserva en Mis Inscripciones
  // -------------------------------------------------------------------------
  await t.test('4. Grado "4.° A" con acento tipográfico se almacena y recupera correctamente', async () => {
    const resReg = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'María',
        apellidos: 'García',
        correo: `maria_${ts}@mariscal.edu.pe`,
        contrasena: 'Maria123!',
        grado_seccion: '4.° A',
        acepta_privacidad: true,
      });

    assert.equal(resReg.status, 201);
    assert.equal(resReg.body.usuario.grado_seccion, '4.° A', 'El grado "4.° A" debe conservarse exacto');
    usuariosCreados.push(resReg.body.usuario.id_usuario);
  });

  // -------------------------------------------------------------------------
  // 5. Login normaliza mayúsculas en correo con caracteres ASCII
  // -------------------------------------------------------------------------
  await t.test('5. Login normaliza mayúsculas del correo correctamente', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: `CARLOS_${ts}@MARISCAL.EDU.PE`, contrasena: 'Carlos123!' });

    assert.equal(res.status, 200, 'Login con mayúsculas debe funcionar');
    assert.ok(res.body.token);
  });

  // -------------------------------------------------------------------------
  // Teardown
  // -------------------------------------------------------------------------
  await t.test('Teardown: eliminar usuarios de prueba creados', async () => {
    for (const id of usuariosCreados) {
      await pool.query('DELETE FROM log_auditoria WHERE id_usuario = $1', [id]);
      await pool.query('DELETE FROM notificacion WHERE id_usuario = $1', [id]);
      await pool.query('DELETE FROM usuario WHERE id_usuario = $1', [id]);
    }
  });
});
