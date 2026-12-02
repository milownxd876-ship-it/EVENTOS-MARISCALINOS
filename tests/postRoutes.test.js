import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import supertest from 'supertest';
import { initializeDatabase } from '../src/config/initDb.js';
import postRoutes, { router } from '../src/routes/postRoutes.js';
import { authenticateToken } from '../src/middlewares/authMiddleware.js';
import { createUser, addFriend } from '../src/models/userModel.js';
import { createPost } from '../src/models/postModel.js';
import { generateToken } from '../src/utils/token.js';

// Inicializar la base de datos SQLite antes de las pruebas
initializeDatabase();

test('Enrutador de Publicaciones REST (src/routes/postRoutes.js)', async (t) => {
  await t.test('1. Inspección estructural del router y cumplimiento de SRP', () => {
    assert.ok(postRoutes, 'postRoutes debe exportarse correctamente');
    assert.equal(postRoutes, router, 'Las exportaciones nombradas y por defecto deben coincidir');

    // Comprobar que el middleware global authenticateToken esté registrado en el router
    const middlewareLayers = postRoutes.stack.filter((layer) => !layer.route);
    assert.ok(
      middlewareLayers.some((layer) => layer.handle === authenticateToken),
      'El middleware authenticateToken debe aplicarse globalmente en el router (RN-02)'
    );

    // Inspección de rutas registradas
    const routeLayers = postRoutes.stack.filter((layer) => layer.route);
    const routePaths = routeLayers.map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods),
    }));

    // Verificar ruta raíz /
    const rootRoute = routePaths.find((r) => r.path === '/');
    assert.ok(rootRoute, 'Debe existir la ruta raíz /');
    assert.ok(rootRoute.methods.includes('get'), 'La ruta / debe soportar GET');
    assert.ok(rootRoute.methods.includes('post'), 'La ruta / debe soportar POST');

    // Verificar ruta dinamica /:id
    const idRoute = routePaths.find((r) => r.path === '/:id');
    assert.ok(idRoute, 'Debe existir la ruta /:id');
    assert.ok(idRoute.methods.includes('delete'), 'La ruta /:id debe soportar DELETE');
  });

  // Configurar aplicación Express para pruebas de integración HTTP
  const app = express();
  app.use(express.json());
  app.use('/api/v1/posts', postRoutes);

  // Manejo de errores global estandarizado
  app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      status: 'error',
      message: err.message,
    });
  });

  const request = supertest(app);
  const ts = Date.now();

  // Usuarios de prueba
  const authorUser = await createUser({
    fullName: `Autor Publicaciones ${ts}`,
    email: `autor_post_${ts}@mariscal.edu.pe`,
    passwordHash: 'hashSeguro123!',
  });

  const otherUser = await createUser({
    fullName: `Otro Usuario ${ts}`,
    email: `otro_post_${ts}@mariscal.edu.pe`,
    passwordHash: 'hashSeguro456!',
  });

  const authorToken = generateToken({ userId: authorUser.id, email: authorUser.email });
  const otherToken = generateToken({ userId: otherUser.id, email: otherUser.email });

  await t.test('2. Rechazo global de acceso sin autenticación (RN-02 - 401 Unauthorized)', async () => {
    try {
      const resPost = await request.post('/api/v1/posts').send({ content: 'Hola sin auth' });
      assert.equal(resPost.status, 401, 'POST / sin token debe retornar 401');

      const resGet = await request.get('/api/v1/posts');
      assert.equal(resGet.status, 401, 'GET / sin token debe retornar 401');

      const resDelete = await request.delete('/api/v1/posts/1');
      assert.equal(resDelete.status, 401, 'DELETE /:id sin token debe retornar 401');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  let createdPostId;

  await t.test('3. POST /api/v1/posts - Creación exitosa de publicaciones (RF-03, RF-04)', async () => {
    try {
      const res = await request
        .post('/api/v1/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          content: 'Publicación de prueba escolar en postRoutes',
          visibility: 'PUBLIC',
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.status, 'success');
      assert.ok(res.body.data.post);
      assert.equal(res.body.data.post.content, 'Publicación de prueba escolar en postRoutes');
      assert.equal(res.body.data.post.visibility, 'PUBLIC');
      assert.equal(res.body.data.post.user_id, authorUser.id);
      createdPostId = res.body.data.post.id;
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  await t.test('4. POST /api/v1/posts - Validación de entradas (400 Bad Request)', async () => {
    try {
      // Contenido vacío
      const resEmpty = await request
        .post('/api/v1/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({ content: '   ', visibility: 'PUBLIC' });
      assert.equal(resEmpty.status, 400);

      // Visibilidad inválida
      const resBadVis = await request
        .post('/api/v1/posts')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({ content: 'Contenido válido', visibility: 'INVALID_VISIBILITY' });
      assert.equal(resBadVis.status, 400);
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  await t.test('5. GET /api/v1/posts - Consulta de feed protegido (RF-04)', async () => {
    try {
      const res = await request
        .get('/api/v1/posts')
        .set('Authorization', `Bearer ${authorToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'success');
      assert.ok(Array.isArray(res.body.data.posts));
      assert.ok(res.body.data.posts.some((p) => p.id === createdPostId));
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });

  await t.test('6. DELETE /api/v1/posts/:id - Control de acceso y propiedad (RN-03)', async () => {
    try {
      // Intento de eliminación por parte de un usuario que no es el autor (403 Forbidden)
      const resForbidden = await request
        .delete(`/api/v1/posts/${createdPostId}`)
        .set('Authorization', `Bearer ${otherToken}`);

      assert.equal(resForbidden.status, 403, 'Usuario no propietario debe recibir 403 Forbidden');

      // Parámetro ID no numérico o inválido (400 Bad Request)
      const resBadId = await request
        .delete('/api/v1/posts/abc')
        .set('Authorization', `Bearer ${authorToken}`);
      assert.equal(resBadId.status, 400);

      // Publicación inexistente (404 Not Found)
      const resNotFound = await request
        .delete('/api/v1/posts/999999')
        .set('Authorization', `Bearer ${authorToken}`);
      assert.equal(resNotFound.status, 404);

      // Eliminación exitosa por parte del autor legítimo (200 OK)
      const resSuccess = await request
        .delete(`/api/v1/posts/${createdPostId}`)
        .set('Authorization', `Bearer ${authorToken}`);

      assert.equal(resSuccess.status, 200);
      assert.equal(resSuccess.body.status, 'success');
    } catch (err) {
      if (err.code === 'EACCES') {
        t.skip('Sandbox restringido para sockets en supertest');
      } else {
        throw err;
      }
    }
  });
});
