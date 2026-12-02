import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import supertest from 'supertest';
import { initializeDatabase } from '../src/config/initDb.js';
import { createUser } from '../src/models/userModel.js';
import { generateToken } from '../src/utils/token.js';
import { authenticateToken } from '../src/middlewares/authMiddleware.js';
import { AppError } from '../src/utils/AppError.js';

// Inicializar esquema SQLite antes de las pruebas
initializeDatabase();

// Configurar Express para pruebas HTTP de integración
const app = express();
app.use(express.json());

// Endpoint protegido de prueba
app.get('/api/v1/protected', authenticateToken, (req, res) => {
  res.json({
    status: 'success',
    user: req.user,
  });
});

// Middleware global de manejo de errores
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: err.message,
  });
});

const request = supertest(app);

test('Middleware de Autenticación y Control de Acceso (src/middlewares/authMiddleware.js)', async (t) => {
  const uniqueTimestamp = Date.now();
  const testUser = await createUser({
    fullName: 'Usuario Middleware Test',
    email: `mw_${uniqueTimestamp}@mariscalcaceres.edu.pe`,
    passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyz1234567890123456789012',
  });

  const validToken = generateToken({
    userId: testUser.id,
    email: testUser.email,
  });

  await t.test('1. Unidad: Rechazo ante cabecera Authorization ausente (401)', async () => {
    const req = { headers: {} };
    let capturedError = null;

    await authenticateToken(req, {}, (err) => {
      capturedError = err;
    });

    assert.ok(capturedError instanceof AppError, 'Debe lanzar AppError');
    assert.equal(capturedError.statusCode, 401, 'Debe retornar código HTTP 401');
    assert.match(capturedError.message, /no autorizado|Token no proporcionado/i);
  });

  await t.test('2. Unidad: Rechazo ante formato de cabecera no Bearer (401)', async () => {
    const invalidHeaders = [
      'Basic dXNlcjpwYXNz',
      'Token ' + validToken,
      'Bearer',
      'Bearer ',
      'bearer ' + validToken, // no cumple 'Bearer ' estricto
      'Bearer   ',
    ];

    for (const headerVal of invalidHeaders) {
      const req = { headers: { authorization: headerVal } };
      let capturedError = null;

      await authenticateToken(req, {}, (err) => {
        capturedError = err;
      });

      assert.ok(capturedError instanceof AppError, `Debe fallar para cabecera: "${headerVal}"`);
      assert.equal(capturedError.statusCode, 401);
    }
  });

  await t.test('3. Unidad: Rechazo ante token corrupto o expirado (401)', async () => {
    // Token corrupto
    const reqCorrupt = { headers: { authorization: `Bearer ${validToken}corrupto` } };
    let errorCorrupt = null;
    await authenticateToken(reqCorrupt, {}, (err) => {
      errorCorrupt = err;
    });
    assert.ok(errorCorrupt instanceof AppError);
    assert.equal(errorCorrupt.statusCode, 401);

    // Token expirado
    const expiredToken = generateToken({ userId: testUser.id, email: testUser.email }, { expiresIn: '1ms' });
    await new Promise((r) => setTimeout(r, 20));

    const reqExpired = { headers: { authorization: `Bearer ${expiredToken}` } };
    let errorExpired = null;
    await authenticateToken(reqExpired, {}, (err) => {
      errorExpired = err;
    });
    assert.ok(errorExpired instanceof AppError);
    assert.equal(errorExpired.statusCode, 401);
  });

  await t.test('4. Unidad: Rechazo ante usuario inexistente en base de datos (401)', async () => {
    const orphanToken = generateToken({
      userId: 999999, // Usuario que no existe en SQLite
      email: 'huerfano@correo.com',
    });

    const reqOrphan = { headers: { authorization: `Bearer ${orphanToken}` } };
    let capturedError = null;

    await authenticateToken(reqOrphan, {}, (err) => {
      capturedError = err;
    });

    assert.ok(capturedError instanceof AppError);
    assert.equal(capturedError.statusCode, 401);
    assert.match(capturedError.message, /ya no existe/i);
  });

  await t.test('5. Unidad: Acceso concedido con token válido e inyección en req.user', async () => {
    const req = { headers: { authorization: `Bearer ${validToken}` } };
    let nextCalled = false;

    await authenticateToken(req, {}, (err) => {
      if (err) throw err;
      nextCalled = true;
    });

    assert.equal(nextCalled, true, 'Debe invocar next() sin errores');
    assert.ok(req.user, 'Debe inyectar req.user');
    assert.equal(req.user.id, testUser.id, 'req.user.id debe coincidir con el usuario en BD');
    assert.equal(req.user.email, testUser.email, 'req.user.email debe coincidir');
    assert.equal(req.user.fullName, testUser.fullName, 'req.user.fullName debe coincidir');
  });

  await t.test('6. Integración HTTP: Acceso concedido a endpoint protegido (200)', async () => {
    try {
      const response = await request
        .get('/api/v1/protected')
        .set('Authorization', `Bearer ${validToken}`);

      assert.equal(response.status, 200, 'Debe responder con 200 OK');
      assert.equal(response.body.status, 'success');
      assert.equal(response.body.user.id, testUser.id);
      assert.equal(response.body.user.email, testUser.email);
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });

  await t.test('7. Integración HTTP: Rechazo a endpoint protegido sin token (401)', async () => {
    try {
      const response = await request.get('/api/v1/protected');
      assert.equal(response.status, 401, 'Debe responder con 401 Unauthorized');
      assert.equal(response.body.status, 'error');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });
});
