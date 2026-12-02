import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { signToken, authRequired, requireRole } from '../../server/auth.js';

test('Unitaria: Autenticación, Tokens JWT y Roles (server/auth.js)', async (t) => {
  const usuarioMock = {
    id_usuario: 42,
    rol: 'estudiante',
    correo: 'alumno@mariscal.edu.pe',
  };

  let tokenGenerado = '';

  await t.test('signToken genera un JWT válido con el payload esperado', () => {
    tokenGenerado = signToken(usuarioMock);
    assert.ok(typeof tokenGenerado === 'string' && tokenGenerado.length > 20);

    const decoded = jwt.decode(tokenGenerado);
    assert.equal(decoded.id_usuario, 42);
    assert.equal(decoded.rol, 'estudiante');
    assert.equal(decoded.correo, 'alumno@mariscal.edu.pe');
    assert.ok(decoded.exp > decoded.iat);
  });

  await t.test('authRequired rechaza peticiones sin cabecera Authorization (401)', () => {
    const req = { headers: {} };
    let statusEnviado = 0;
    let jsonEnviado = null;
    const res = {
      status(s) {
        statusEnviado = s;
        return this;
      },
      json(data) {
        jsonEnviado = data;
      },
    };
    let nextLlamado = false;

    authRequired(req, res, () => { nextLlamado = true; });

    assert.equal(statusEnviado, 401);
    assert.equal(jsonEnviado.error, 'No autenticado');
    assert.equal(nextLlamado, false);
  });

  await t.test('authRequired rechaza token malformado o manipulado (401)', () => {
    const req = { headers: { authorization: 'Bearer token_invalido_xyz' } };
    let statusEnviado = 0;
    let jsonEnviado = null;
    const res = {
      status(s) {
        statusEnviado = s;
        return this;
      },
      json(data) {
        jsonEnviado = data;
      },
    };
    let nextLlamado = false;

    authRequired(req, res, () => { nextLlamado = true; });

    assert.equal(statusEnviado, 401);
    assert.equal(jsonEnviado.error, 'Sesión inválida o expirada');
    assert.equal(nextLlamado, false);
  });

  await t.test('authRequired valida token firmado correctamente y puebla req.user', () => {
    const req = { headers: { authorization: `Bearer ${tokenGenerado}` } };
    const res = {
      status() { return this; },
      json() {},
    };
    let nextLlamado = false;

    authRequired(req, res, () => { nextLlamado = true; });

    assert.equal(nextLlamado, true);
    assert.ok(req.user);
    assert.equal(req.user.id_usuario, 42);
    assert.equal(req.user.rol, 'estudiante');
  });

  await t.test('requireRole concede acceso si el rol del usuario está permitido', () => {
    const middleware = requireRole('estudiante', 'docente');
    const req = { user: { id_usuario: 42, rol: 'estudiante' } };
    const res = {};
    let nextLlamado = false;

    middleware(req, res, () => { nextLlamado = true; });

    assert.equal(nextLlamado, true);
  });

  await t.test('requireRole bloquea con 403 si el rol del usuario no tiene permisos', () => {
    const middleware = requireRole('administrador', 'docente');
    const req = { user: { id_usuario: 42, rol: 'estudiante' } };
    let statusEnviado = 0;
    let jsonEnviado = null;
    const res = {
      status(s) {
        statusEnviado = s;
        return this;
      },
      json(data) {
        jsonEnviado = data;
      },
    };
    let nextLlamado = false;

    middleware(req, res, () => { nextLlamado = true; });

    assert.equal(statusEnviado, 403);
    assert.equal(jsonEnviado.error, 'No tienes permiso para esta acción');
    assert.equal(nextLlamado, false);
  });
});
