import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase } from '../src/config/initDb.js';
import {
  ALLOWED_VISIBILITIES,
  createNewPost,
  getFeed,
  removePost,
} from '../src/controllers/postController.js';
import { createUser } from '../src/models/userModel.js';
import { AppError } from '../src/utils/AppError.js';

// Inicializar base de datos SQLite antes de las pruebas
initializeDatabase();

/**
 * Helper para simular un objeto de respuesta HTTP de Express.
 */
function createMockResponse() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
}

test('Controlador de Publicaciones (src/controllers/postController.js)', async (t) => {
  assert.deepEqual(
    ALLOWED_VISIBILITIES,
    ['PUBLIC', 'FRIENDS', 'PRIVATE'],
    'ALLOWED_VISIBILITIES debe contener los 3 niveles de privacidad'
  );

  const ts = Date.now();
  const autor = await createUser({
    fullName: `Autor Controller ${ts}`,
    email: `autor_ctrl_${ts}@mariscal.edu.pe`,
    passwordHash: 'hash123!',
  });

  const otroUsuario = await createUser({
    fullName: `Otro Usuario ${ts}`,
    email: `otro_ctrl_${ts}@mariscal.edu.pe`,
    passwordHash: 'hash456!',
  });

  let postIdCreado = null;

  await t.test('1. createNewPost - Creación exitosa (201) con visibilidad explícita y por defecto', async () => {
    // A. Visibilidad explícita FRIENDS
    const req1 = {
      user: { id: autor.id },
      body: {
        content: 'Publicación de prueba para amigos',
        visibility: 'FRIENDS',
      },
    };
    const res1 = createMockResponse();
    let err1 = null;

    await createNewPost(req1, res1, (e) => { err1 = e; });

    assert.equal(err1, null);
    assert.equal(res1.statusCode, 201);
    assert.equal(res1.body.status, 'success');
    assert.ok(res1.body.data.post);
    assert.equal(res1.body.data.post.visibility, 'FRIENDS');
    assert.equal(res1.body.data.post.author_name, autor.fullName);

    postIdCreado = res1.body.data.post.id;

    // B. Visibilidad por defecto PUBLIC al omitir visibility
    const req2 = {
      user: { id: autor.id },
      body: { content: 'Publicación sin visibilidad explícita' },
    };
    const res2 = createMockResponse();
    let err2 = null;

    await createNewPost(req2, res2, (e) => { err2 = e; });

    assert.equal(err2, null);
    assert.equal(res2.statusCode, 201);
    assert.equal(res2.body.data.post.visibility, 'PUBLIC');
  });

  await t.test('2. createNewPost - Validaciones de contenido y visibilidad (400)', async () => {
    // Contenido vacío
    const reqVacio = { user: { id: autor.id }, body: { content: '   ' } };
    let errVacio = null;
    await createNewPost(reqVacio, createMockResponse(), (e) => { errVacio = e; });
    assert.ok(errVacio instanceof AppError);
    assert.equal(errVacio.statusCode, 400);

    // Contenido excesivo (> 1000 caracteres)
    const reqLargo = { user: { id: autor.id }, body: { content: 'A'.repeat(1001) } };
    let errLargo = null;
    await createNewPost(reqLargo, createMockResponse(), (e) => { errLargo = e; });
    assert.ok(errLargo instanceof AppError);
    assert.equal(errLargo.statusCode, 400);

    // Visibilidad inválida
    const reqVisInv = { user: { id: autor.id }, body: { content: 'Hola', visibility: 'SECRET' } };
    let errVisInv = null;
    await createNewPost(reqVisInv, createMockResponse(), (e) => { errVisInv = e; });
    assert.ok(errVisInv instanceof AppError);
    assert.equal(errVisInv.statusCode, 400);

    // Sesión no autenticada (401)
    const reqUnauth = { user: null, body: { content: 'Hola' } };
    let errUnauth = null;
    await createNewPost(reqUnauth, createMockResponse(), (e) => { errUnauth = e; });
    assert.ok(errUnauth instanceof AppError);
    assert.equal(errUnauth.statusCode, 401);
  });

  await t.test('3. getFeed - Obtención del feed de publicaciones (200)', async () => {
    const req = { user: { id: autor.id } };
    const res = createMockResponse();
    let nextError = null;

    await getFeed(req, res, (e) => { nextError = e; });

    assert.equal(nextError, null);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.status, 'success');
    assert.ok(Array.isArray(res.body.data.posts));
    assert.ok(res.body.data.posts.length >= 1);
  });

  await t.test('4. removePost - Control estricto de propiedad RN-03 (403 Forbidden)', async () => {
    // Otro usuario intenta eliminar la publicación del autor
    const reqAjeno = {
      user: { id: otroUsuario.id },
      params: { id: String(postIdCreado) },
    };
    let errAjeno = null;

    await removePost(reqAjeno, createMockResponse(), (e) => { errAjeno = e; });

    assert.ok(errAjeno instanceof AppError);
    assert.equal(errAjeno.statusCode, 403, 'Debe denegar la eliminación de publicaciones ajenas con 403');
    assert.match(errAjeno.message, /permiso/i);
  });

  await t.test('5. removePost - Rechazos operacionales por ID inexistente (404) e inválido (400)', async () => {
    // ID inexistente
    const req404 = { user: { id: autor.id }, params: { id: '999999' } };
    let err404 = null;
    await removePost(req404, createMockResponse(), (e) => { err404 = e; });
    assert.ok(err404 instanceof AppError);
    assert.equal(err404.statusCode, 404);

    // ID no numérico
    const req400 = { user: { id: autor.id }, params: { id: 'invalido' } };
    let err400 = null;
    await removePost(req400, createMockResponse(), (e) => { err400 = e; });
    assert.ok(err400 instanceof AppError);
    assert.equal(err400.statusCode, 400);
  });

  await t.test('6. removePost - Eliminación exitosa por el propietario (200 OK)', async () => {
    const reqExito = {
      user: { id: autor.id },
      params: { id: String(postIdCreado) },
    };
    const resExito = createMockResponse();
    let nextError = null;

    await removePost(reqExito, resExito, (e) => { nextError = e; });

    assert.equal(nextError, null);
    assert.equal(resExito.statusCode, 200);
    assert.equal(resExito.body.status, 'success');
    assert.match(resExito.body.data.message, /eliminada/i);
  });
});
