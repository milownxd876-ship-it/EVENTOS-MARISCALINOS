import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase } from '../src/config/initDb.js';
import {
  getMyProfile,
  updateMyProfile,
  getUserProfileById,
  searchUsers,
  connectFriend,
} from '../src/controllers/userController.js';
import { createUser } from '../src/models/userModel.js';
import { AppError } from '../src/utils/AppError.js';

// Inicializar esquema de base de datos antes de las pruebas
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

test('Controlador de Usuarios (src/controllers/userController.js)', async (t) => {
  const ts = Date.now();
  // Crear usuarios de prueba para ejercitar los casos
  const user1 = await createUser({
    fullName: `Estudiante Primario ${ts}`,
    email: `estudiante1_${ts}@mariscal.edu.pe`,
    passwordHash: 'hashSeguro123!',
  });

  const user2 = await createUser({
    fullName: `Compañero Secundario ${ts}`,
    email: `estudiante2_${ts}@mariscal.edu.pe`,
    passwordHash: 'hashSeguro456!',
  });

  await t.test('1. getMyProfile - Consulta exitosa de perfil propio con email', async () => {
    const req = { user: { id: user1.id } };
    const res = createMockResponse();
    let nextError = null;

    await getMyProfile(req, res, (err) => { nextError = err; });

    assert.equal(nextError, null, 'No debe emitir error');
    assert.equal(res.statusCode, 200, 'Debe retornar 200 OK');
    assert.equal(res.body.status, 'success');
    assert.equal(res.body.data.user.id, user1.id);
    assert.equal(res.body.data.user.email, user1.email, 'El perfil propio debe incluir el correo electrónico');
    assert.equal(res.body.data.user.password_hash, undefined, 'Nunca debe exponer password_hash');
  });

  await t.test('1. getMyProfile - Rechazo ante sesión no autenticada (401) o usuario inexistente (404)', async () => {
    // Sin req.user
    const reqUnauth = { user: null };
    const resUnauth = createMockResponse();
    let errUnauth = null;
    await getMyProfile(reqUnauth, resUnauth, (err) => { errUnauth = err; });
    assert.ok(errUnauth instanceof AppError);
    assert.equal(errUnauth.statusCode, 401);

    // Usuario eliminado o id inexistente
    const reqMissing = { user: { id: 999999 } };
    const resMissing = createMockResponse();
    let errMissing = null;
    await getMyProfile(reqMissing, resMissing, (err) => { errMissing = err; });
    assert.ok(errMissing instanceof AppError);
    assert.equal(errMissing.statusCode, 404);
  });

  await t.test('2. updateMyProfile - Actualización exitosa y control de propiedad (RN-03)', async () => {
    const nuevoNombre = `Estudiante Primario Modificado ${ts}`;
    const req = {
      user: { id: user1.id },
      body: { fullName: nuevoNombre },
    };
    const res = createMockResponse();
    let nextError = null;

    await updateMyProfile(req, res, (err) => { nextError = err; });

    assert.equal(nextError, null);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.status, 'success');
    assert.equal(res.body.data.user.fullName, nuevoNombre);
    assert.equal(res.body.data.user.password_hash, undefined);
  });

  await t.test('2. updateMyProfile - Validación de longitud mínima de nombre (400)', async () => {
    const reqCorto = {
      user: { id: user1.id },
      body: { fullName: 'Ab' }, // menos de 3 caracteres
    };
    const res = createMockResponse();
    let err = null;

    await updateMyProfile(reqCorto, res, (e) => { err = e; });

    assert.ok(err instanceof AppError);
    assert.equal(err.statusCode, 400);
    assert.match(err.message, /al menos 3 caracteres/i);
  });

  await t.test('3. getUserProfileById - Privacidad de datos (email omitido para terceros)', async () => {
    // Usuario 1 consulta perfil de Usuario 2
    const req = {
      user: { id: user1.id },
      params: { id: String(user2.id) },
    };
    const res = createMockResponse();
    let nextError = null;

    await getUserProfileById(req, res, (err) => { nextError = err; });

    assert.equal(nextError, null);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.user.id, user2.id);
    assert.equal(res.body.data.user.email, undefined, 'El correo debe ser estrictamente omitido para terceros');
    assert.equal(res.body.data.user.password_hash, undefined);
  });

  await t.test('3. getUserProfileById - Perfil propio consultado por ID expone email', async () => {
    // Usuario 1 consulta su propio ID
    const req = {
      user: { id: user1.id },
      params: { id: String(user1.id) },
    };
    const res = createMockResponse();
    let nextError = null;

    await getUserProfileById(req, res, (err) => { nextError = err; });

    assert.equal(nextError, null);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.user.id, user1.id);
    assert.equal(res.body.data.user.email, user1.email, 'El perfil propio sí debe incluir su email');
  });

  await t.test('3. getUserProfileById - Rechazos operacionales por ID inexistente (404) o inválido (400)', async () => {
    // ID no numérico
    const reqInv = { user: { id: user1.id }, params: { id: 'no-numero' } };
    let errInv = null;
    await getUserProfileById(reqInv, createMockResponse(), (err) => { errInv = err; });
    assert.ok(errInv instanceof AppError);
    assert.equal(errInv.statusCode, 400);

    // ID inexistente
    const reqNotFound = { user: { id: user1.id }, params: { id: '987654' } };
    let errNotFound = null;
    await getUserProfileById(reqNotFound, createMockResponse(), (err) => { errNotFound = err; });
    assert.ok(errNotFound instanceof AppError);
    assert.equal(errNotFound.statusCode, 404);
  });

  await t.test('4. searchUsers - Búsqueda con coincidencia y exclusión de solicitante', async () => {
    const req = {
      user: { id: user1.id },
      query: { q: 'Compañero' },
    };
    const res = createMockResponse();
    let nextError = null;

    await searchUsers(req, res, (err) => { nextError = err; });

    assert.equal(nextError, null);
    assert.equal(res.statusCode, 200);
    assert.ok(Array.isArray(res.body.data.users));
    assert.ok(res.body.data.users.length >= 1);

    // Verificar sanitización en cada resultado
    for (const u of res.body.data.users) {
      assert.notEqual(u.id, user1.id, 'Debe excluir al usuario solicitante');
      assert.equal(u.email, undefined, 'No debe exponer emails en resultados de búsqueda');
      assert.equal(u.password_hash, undefined);
    }
  });

  await t.test('4. searchUsers - Búsqueda vacía retorna arreglo vacío inmediatamente', async () => {
    const reqVacio = {
      user: { id: user1.id },
      query: { q: '   ' },
    };
    const res = createMockResponse();
    let nextError = null;

    await searchUsers(reqVacio, res, (err) => { nextError = err; });

    assert.equal(nextError, null);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data.users, []);
  });

  await t.test('5. connectFriend - Registro exitoso de amistad y prevención de auto-vinculación', async () => {
    // 1. Conexión exitosa con usuario 2
    const reqExito = {
      user: { id: user1.id },
      params: { id: String(user2.id) },
    };
    const resExito = createMockResponse();
    let nextError = null;

    await connectFriend(reqExito, resExito, (err) => { nextError = err; });

    assert.equal(nextError, null);
    assert.equal(resExito.statusCode, 201);
    assert.equal(resExito.body.status, 'success');
    assert.equal(resExito.body.data.friendId, user2.id);

    // 2. Intento de auto-vinculación (400)
    const reqAuto = {
      user: { id: user1.id },
      params: { id: String(user1.id) },
    };
    let errAuto = null;
    await connectFriend(reqAuto, createMockResponse(), (err) => { errAuto = err; });
    assert.ok(errAuto instanceof AppError);
    assert.equal(errAuto.statusCode, 400);
    assert.match(errAuto.message, /a ti mismo/i);

    // 3. Intento de vincular usuario inexistente (404)
    const reqInexistente = {
      user: { id: user1.id },
      params: { id: '999999' },
    };
    let errInexistente = null;
    await connectFriend(reqInexistente, createMockResponse(), (err) => { errInexistente = err; });
    assert.ok(errInexistente instanceof AppError);
    assert.equal(errInexistente.statusCode, 404);
  });
});
