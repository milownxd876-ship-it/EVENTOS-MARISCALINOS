import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase } from '../src/config/initDb.js';
import { register, login } from '../src/controllers/authController.js';
import { verifyToken } from '../src/utils/token.js';
import { AppError } from '../src/utils/AppError.js';

// Inicializar esquema SQLite antes de las pruebas
initializeDatabase();

/**
 * Crea un mock de respuesta de Express para capturar código de estado y payload JSON.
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

test('Controlador de Autenticación (src/controllers/authController.js)', async (t) => {
  const uniqueTimestamp = Date.now();
  const testUser = {
    fullName: 'Estudiante Mariscalino Prueba',
    email: `alumno_${uniqueTimestamp}@mariscalcaceres.edu.pe`,
    password: 'PasswordSegura2026!',
  };

  await t.test('1. Registro exitoso de usuario (RF-01, RNF-01)', async () => {
    const req = {
      body: {
        fullName: testUser.fullName,
        email: testUser.email,
        password: testUser.password,
      },
    };
    const res = createMockResponse();
    let nextCalled = false;

    await register(req, res, (err) => {
      nextCalled = true;
      if (err) throw err;
    });

    assert.equal(nextCalled, false, 'No debe invocar next(err) en un registro exitoso');
    assert.equal(res.statusCode, 201, 'Debe responder con código HTTP 201 Created');
    assert.equal(res.body.status, 'success', 'La estructura de respuesta debe tener status: success');
    assert.ok(res.body.data && res.body.data.user, 'Debe incluir el objeto user dentro de data');

    const { user } = res.body.data;
    assert.ok(user.id, 'El usuario debe poseer un id autoincremental');
    assert.equal(user.fullName, testUser.fullName, 'El nombre completo debe coincidir');
    assert.equal(user.email, testUser.email.toLowerCase(), 'El correo debe coincidir normalizado');
    assert.equal(user.password_hash, undefined, 'Nunca debe exponerse el hash de contraseña al cliente');
    assert.equal(user.password, undefined, 'Nunca debe exponerse la contraseña en texto plano');
  });

  await t.test('2. Validación de entrada en Registro - Campos obligatorios y contraseña corta (400)', async () => {
    const invalidCases = [
      { body: {}, expectedField: 'fullName' },
      { body: { fullName: '', email: 'valido@correo.com', password: 'Password123' }, expectedField: 'fullName' },
      { body: { fullName: 'Nombre Valido', email: '', password: 'Password123' }, expectedField: 'email' },
      { body: { fullName: 'Nombre Valido', email: 'correo-sin-arroba', password: 'Password123' }, expectedField: 'email' },
      { body: { fullName: 'Nombre Valido', email: 'correo@valido.com', password: 'corta' }, expectedField: 'password' },
    ];

    for (const testCase of invalidCases) {
      const req = { body: testCase.body };
      const res = createMockResponse();
      let capturedError = null;

      await register(req, res, (err) => {
        capturedError = err;
      });

      assert.ok(capturedError instanceof AppError, `Debe lanzar AppError para el caso: ${JSON.stringify(testCase.body)}`);
      assert.equal(capturedError.statusCode, 400, 'El código de error debe ser HTTP 400 Bad Request');
    }
  });

  await t.test('3. Regla de Negocio RN-01 - Unicidad de Cuenta (409 Conflict)', async () => {
    const req = {
      body: {
        fullName: 'Intento Duplicado',
        email: testUser.email, // Correo ya registrado en la prueba 1
        password: 'PasswordSegura2026!',
      },
    };
    const res = createMockResponse();
    let capturedError = null;

    await register(req, res, (err) => {
      capturedError = err;
    });

    assert.ok(capturedError instanceof AppError, 'Debe lanzar AppError al intentar duplicar correo');
    assert.equal(capturedError.statusCode, 409, 'El código HTTP debe ser 409 Conflict');
    assert.match(capturedError.message, /ya se encuentra registrado/i, 'El mensaje debe indicar cuenta duplicada');
  });

  await t.test('4. Inicio de sesión exitoso con emisión de JWT (RF-02)', async () => {
    const req = {
      body: {
        email: testUser.email,
        password: testUser.password,
      },
    };
    const res = createMockResponse();
    let nextCalled = false;

    await login(req, res, (err) => {
      nextCalled = true;
      if (err) throw err;
    });

    assert.equal(nextCalled, false, 'No debe llamar a next() en un login exitoso');
    assert.equal(res.statusCode, 200, 'Debe responder con código HTTP 200 OK');
    assert.equal(res.body.status, 'success', 'La respuesta debe tener status: success');

    const { token, user } = res.body.data;
    assert.ok(typeof token === 'string' && token.length > 20, 'Debe retornar un token JWT válido');
    assert.equal(user.email, testUser.email.toLowerCase(), 'El usuario autenticado debe ser el solicitado');
    assert.equal(user.password_hash, undefined, 'No debe exponer password_hash en la respuesta');

    // Verificar que el token emitido sea decodificable por verifyToken
    const decoded = verifyToken(token);
    assert.equal(decoded.email, testUser.email.toLowerCase(), 'El token JWT debe contener el email del usuario');
    assert.ok(decoded.userId, 'El token JWT debe contener el userId del usuario');
  });

  await t.test('5. Validación de presencia en Login (400 Bad Request)', async () => {
    const invalidLoginCases = [
      { body: {} },
      { body: { email: 'solo_email@correo.com' } },
      { body: { password: 'solo_password' } },
    ];

    for (const testCase of invalidLoginCases) {
      const req = { body: testCase.body };
      const res = createMockResponse();
      let capturedError = null;

      await login(req, res, (err) => {
        capturedError = err;
      });

      assert.ok(capturedError instanceof AppError, 'Debe capturar AppError ante datos incompletos');
      assert.equal(capturedError.statusCode, 400, 'Debe retornar código HTTP 400');
    }
  });

  await t.test('6. Verificación de credenciales opaca (401 Unauthorized)', async () => {
    const badCredentials = [
      { email: 'no_existe_en_db@mariscalcaceres.edu.pe', password: 'CualquierPassword123' },
      { email: testUser.email, password: 'PasswordTotalmenteIncorrecta!' },
    ];

    for (const cred of badCredentials) {
      const req = { body: cred };
      const res = createMockResponse();
      let capturedError = null;

      await login(req, res, (err) => {
        capturedError = err;
      });

      assert.ok(capturedError instanceof AppError, 'Debe capturar AppError con credenciales no válidas');
      assert.equal(capturedError.statusCode, 401, 'Debe retornar código HTTP 401 Unauthorized');
      assert.equal(capturedError.message, 'Credenciales inválidas.', 'El mensaje debe ser genérico para evitar enumeración');
    }
  });
});
