process.env.NODE_ENV = 'test';

import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import app from '../app.js';
import { errorMiddleware } from '../src/middlewares/errorMiddleware.js';
import { AppError } from '../src/utils/AppError.js';

test('Aplicación y Servidor Principal (app.js)', async (t) => {
  const request = supertest(app);

  await t.test('1. Despacho de archivos estáticos desde public/', async () => {
    try {
      const resHtml = await request.get('/index.html');
      assert.equal(resHtml.status, 200);
      assert.ok(resHtml.headers['content-type'].includes('text/html'));
      assert.ok(resHtml.text.includes('Eventos Mariscalinos'));

      const resCss = await request.get('/css/styles.css');
      assert.equal(resCss.status, 200);
      assert.ok(resCss.headers['content-type'].includes('text/css'));
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  await t.test('2. Enrutamiento montado en /api/v1/auth', async () => {
    try {
      // Petición a login sin credenciales debe invocar authRoutes y retornar 400 Bad Request
      const res = await request
        .post('/api/v1/auth/login')
        .send({});

      assert.equal(res.status, 400);
      assert.equal(res.body.status, 'error');
      assert.ok(res.body.message);
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  await t.test('3. Enrutamiento montado en /api/v1/users', async () => {
    try {
      // Petición a /me sin token debe ser interceptada por authMiddleware retornando 401
      const res = await request.get('/api/v1/users/me');
      assert.equal(res.status, 401);
      assert.equal(res.body.status, 'error');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  await t.test('4. Enrutamiento montado en /api/v1/posts', async () => {
    try {
      // Petición a /posts sin token debe ser interceptada por authMiddleware retornando 401
      const res = await request.get('/api/v1/posts');
      assert.equal(res.status, 401);
      assert.equal(res.body.status, 'error');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  await t.test('5. Captura de rutas no registradas bajo /api/* (404 Not Found)', async () => {
    try {
      const resGetNotFound = await request.get('/api/v1/ruta-inexistente');
      assert.equal(resGetNotFound.status, 404);
      assert.equal(resGetNotFound.body.status, 'error');
      assert.equal(resGetNotFound.body.message, 'Ruta no encontrada');

      const resPostNotFound = await request.post('/api/no-existe');
      assert.equal(resPostNotFound.status, 404);
      assert.equal(resPostNotFound.body.status, 'error');
      assert.equal(resPostNotFound.body.message, 'Ruta no encontrada');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  await t.test('6. Verificación unitaria de errorMiddleware', () => {
    // Simulación de objetos req, res y next
    let capturedStatus;
    let capturedJson;

    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(payload) {
        capturedJson = payload;
        return this;
      },
    };

    // Caso A: AppError con código 403
    const customErr = new AppError('Acceso denegado de prueba', 403);
    errorMiddleware(customErr, {}, mockRes, () => {});
    assert.equal(capturedStatus, 403);
    assert.deepEqual(capturedJson, {
      status: 'error',
      message: 'Acceso denegado de prueba',
    });

    // Caso B: Error genérico no controlado (500)
    const genericErr = new Error('Fallo imprevisto');
    errorMiddleware(genericErr, {}, mockRes, () => {});
    assert.equal(capturedStatus, 500);
    assert.deepEqual(capturedJson, {
      status: 'error',
      message: 'Fallo imprevisto',
    });
  });
});
