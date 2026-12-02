/**
 * tests/integration/asistentes-login.test.js
 * Pruebas de integración: login con credenciales de asistentes semilla reales.
 * Prerequisito: npm run seed:asistentes
 * Ejecutar: node --test tests/integration/asistentes-login.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';

test('Integración: Login con credenciales de asistentes semilla', async (t) => {

  const ASISTENTES = [
    { correo: 'director@mariscal.edu.pe',           clave: 'Director123!', rol: 'administrador', nombre: 'Director' },
    { correo: 'prof.garcia@mariscal.edu.pe',         clave: 'Docente123!',  rol: 'docente',        nombre: 'García' },
    { correo: 'prof.munoz@mariscal.edu.pe',          clave: 'Docente123!',  rol: 'docente',        nombre: 'Muñoz' },
    { correo: 'lucia.quispe@mariscal.edu.pe',        clave: 'Lucia123!',    rol: 'estudiante',     nombre: 'Lucía' },
    { correo: 'jose.mamani@mariscal.edu.pe',         clave: 'Jose123!',     rol: 'estudiante',     nombre: 'José' },
    { correo: 'ana.flores@mariscal.edu.pe',          clave: 'Ana123!',      rol: 'estudiante',     nombre: 'Ana' },
    { correo: 'carlos.naupas@mariscal.edu.pe',       clave: 'Carlos123!',   rol: 'estudiante',     nombre: 'Carlos' },
    { correo: 'sofia.vargas@colegio-san-carlos.edu.pe', clave: 'Sofia123!', rol: 'estudiante',     nombre: 'Sofía' },
  ];

  for (const asistente of ASISTENTES) {
    await t.test(`Login: ${asistente.correo}`, async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ correo: asistente.correo, contrasena: asistente.clave });

      assert.equal(res.status, 200, `${asistente.correo} debe responder 200`);
      assert.ok(res.body.token, 'Debe recibir token JWT');
      assert.equal(res.body.usuario.rol, asistente.rol, `Rol debe ser ${asistente.rol}`);
      assert.equal(res.body.usuario.correo, asistente.correo, 'Correo debe coincidir');
      assert.ok(
        res.body.usuario.nombres.includes(asistente.nombre) ||
        res.body.usuario.apellidos.includes(asistente.nombre),
        `Nombre "${asistente.nombre}" debe estar en los datos del usuario`,
      );
    });
  }

  await t.test('Rechazo de credencial incorrecta para asistente semilla (401)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'lucia.quispe@mariscal.edu.pe', contrasena: 'ClaveErronea!' });

    assert.equal(res.status, 401);
    assert.ok(res.body.error);
  });

  await t.test('Token JWT de asistente docente contiene rol y correo correctos', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'prof.garcia@mariscal.edu.pe', contrasena: 'Docente123!' });

    assert.equal(res.status, 200);
    // Decodificar payload del JWT (sin verificar firma)
    const payload = JSON.parse(Buffer.from(res.body.token.split('.')[1], 'base64url').toString());
    assert.equal(payload.rol, 'docente');
    assert.equal(payload.correo, 'prof.garcia@mariscal.edu.pe');
    assert.ok(payload.id_usuario > 0);
  });
});
