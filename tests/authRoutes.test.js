import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import supertest from 'supertest';
import { initializeDatabase } from '../src/config/initDb.js';
import authRoutes, { router } from '../src/routes/authRoutes.js';
import { register, login } from '../src/controllers/authController.js';

// Inicializar esquema SQLite antes de las pruebas
initializeDatabase();

test('Enrutador de Autenticación REST (src/routes/authRoutes.js)', async (t) => {
  await t.test('1. Inspección estructural del router y cumplimiento de SRP', () => {
    assert.ok(authRoutes, 'authRoutes debe exportarse correctamente');
    assert.equal(authRoutes, router, 'Las exportaciones nombradas y por defecto deben coincidir');
    assert.equal(authRoutes.stack.length, 2, 'El enrutador debe contener exactamente 2 capas de ruta');

    const routes = authRoutes.stack.map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods),
      handle: layer.route.stack[0].handle,
    }));

    const registerRoute = routes.find((r) => r.path === '/register');
    assert.ok(registerRoute, 'Debe existir la ruta /register');
    assert.ok(registerRoute.methods.includes('post'), 'La ruta /register debe responder a POST');
    assert.equal(registerRoute.handle, register, 'La ruta /register debe asociar el controlador register');

    const loginRoute = routes.find((r) => r.path === '/login');
    assert.ok(loginRoute, 'Debe existir la ruta /login');
    assert.ok(loginRoute.methods.includes('post'), 'La ruta /login debe responder a POST');
    assert.equal(loginRoute.handle, login, 'La ruta /login debe asociar el controlador login');
  });

  // Configurar aplicación Express de prueba para montar authRoutes bajo /api/v1/auth
  const app = express();
  app.use(express.json());
  app.use('/api/v1/auth', authRoutes);

  // Middleware global de captura de errores para traducir AppError a respuestas JSON
  app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      status: 'error',
      message: err.message,
    });
  });

  const request = supertest(app);
  const uniqueTimestamp = Date.now();
  const testUser = {
    fullName: 'Usuario Rutas Test',
    email: `rutas_${uniqueTimestamp}@mariscalcaceres.edu.pe`,
    password: 'PasswordValido2026!',
  };

  await t.test('2. POST /api/v1/auth/register - Registro exitoso (201)', async () => {
    try {
      const response = await request
        .post('/api/v1/auth/register')
        .send({
          fullName: testUser.fullName,
          email: testUser.email,
          password: testUser.password,
        });

      assert.equal(response.status, 201, 'Debe responder con código HTTP 201 Created');
      assert.equal(response.body.status, 'success');
      assert.ok(response.body.data && response.body.data.user);
      assert.equal(response.body.data.user.email, testUser.email.toLowerCase());
      assert.equal(response.body.data.user.fullName, testUser.fullName);
      assert.equal(response.body.data.user.password_hash, undefined, 'No debe exponer password_hash');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });

  await t.test('3. POST /api/v1/auth/register - Rechazo por validación de entrada (400)', async () => {
    try {
      const response = await request
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Sin Password',
          email: 'correo_valido@mariscalcaceres.edu.pe',
        });

      assert.equal(response.status, 400, 'Debe retornar código HTTP 400 Bad Request');
      assert.equal(response.body.status, 'error');
      assert.ok(response.body.message);
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });

  await t.test('4. POST /api/v1/auth/register - Rechazo por correo duplicado (409)', async () => {
    try {
      const response = await request
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Otro Usuario Mismo Correo',
          email: testUser.email,
          password: 'PasswordValido2026!',
        });

      assert.equal(response.status, 409, 'Debe retornar código HTTP 409 Conflict ante duplicados (RN-01)');
      assert.equal(response.body.status, 'error');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });

  await t.test('5. POST /api/v1/auth/login - Inicio de sesión exitoso (200)', async () => {
    try {
      const response = await request
        .post('/api/v1/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        });

      assert.equal(response.status, 200, 'Debe retornar código HTTP 200 OK');
      assert.equal(response.body.status, 'success');
      assert.ok(typeof response.body.data.token === 'string', 'Debe incluir un token JWT');
      assert.equal(response.body.data.user.email, testUser.email.toLowerCase());
      assert.equal(response.body.data.user.password_hash, undefined);
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });

  await t.test('6. POST /api/v1/auth/login - Rechazo por credenciales faltantes (400)', async () => {
    try {
      const response = await request
        .post('/api/v1/auth/login')
        .send({
          email: testUser.email,
        });

      assert.equal(response.status, 400, 'Debe retornar código HTTP 400 ante credenciales incompletas');
      assert.equal(response.body.status, 'error');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });

  await t.test('7. POST /api/v1/auth/login - Rechazo por credenciales incorrectas (401)', async () => {
    try {
      const response = await request
        .post('/api/v1/auth/login')
        .send({
          email: testUser.email,
          password: 'PasswordTotalmenteErronea!',
        });

      assert.equal(response.status, 401, 'Debe retornar código HTTP 401 Unauthorized');
      assert.equal(response.body.status, 'error');
      assert.equal(response.body.message, 'Credenciales inválidas.');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });

  await t.test('8. Acceso a método no permitido (GET en vez de POST)', async () => {
    try {
      const response = await request.get('/api/v1/auth/register');
      assert.equal(response.status, 404, 'GET /register debe responder con 404 Not Found');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Conexión TCP loopback bloqueada por sandbox de Windows');
        return;
      }
      throw err;
    }
  });
});
