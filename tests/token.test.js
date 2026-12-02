import test from 'node:test';
import assert from 'node:assert/strict';
import { generateToken, verifyToken, JWT_SECRET, TOKEN_EXPIRATION } from '../src/utils/token.js';
import { AppError } from '../src/utils/AppError.js';

test('Módulo Utilitario de Tokens JWT (src/utils/token.js)', async (t) => {
  await t.test('1. Configuración de constantes de entorno y JWT', () => {
    assert.ok(typeof JWT_SECRET === 'string' && JWT_SECRET.length > 0, 'JWT_SECRET debe ser una cadena no vacía');
    assert.ok(typeof TOKEN_EXPIRATION === 'string' && TOKEN_EXPIRATION.length > 0, 'TOKEN_EXPIRATION debe estar definido');
  });

  await t.test('2. Instanciación y propiedades de AppError', () => {
    const error = new AppError('Acceso no autorizado', 401);
    assert.ok(error instanceof Error, 'AppError debe heredar de Error');
    assert.equal(error.name, 'AppError');
    assert.equal(error.statusCode, 401);
    assert.equal(error.isOperational, true);
    assert.equal(error.message, 'Acceso no autorizado');
  });

  await t.test('3. Función generateToken - Generación exitosa de JWT tras login (RF-02)', () => {
    const userPayload = {
      id: 101,
      email: 'estudiante@mariscalcaceres.edu.pe',
      role: 'STUDENT',
      full_name: 'Estudiante Mariscalino'
    };

    const token = generateToken(userPayload);
    assert.ok(typeof token === 'string', 'El token generado debe ser un string');

    const parts = token.split('.');
    assert.equal(parts.length, 3, 'El token JWT debe contener 3 segmentos (header.payload.signature)');

    // Soporte alternativo con userId
    const tokenConUserId = generateToken({
      userId: 202,
      email: 'docente@mariscalcaceres.edu.pe'
    });
    assert.ok(typeof tokenConUserId === 'string', 'Debe permitir generar token con propiedad userId');
  });

  await t.test('4. Función generateToken - Validación estricta de payload', () => {
    const invalidPayloads = [
      null,
      undefined,
      'string',
      12345,
      [],
      {}, // sin id ni email
      { id: 1 }, // sin email
      { email: 'correo@ejemplo.com' }, // sin id ni userId
      { id: 1, email: '' } // email vacío
    ];

    for (const payload of invalidPayloads) {
      assert.throws(
        () => generateToken(payload),
        (err) => {
          return err instanceof AppError && err.statusCode === 400;
        },
        `Debe rechazar el payload inválido: ${JSON.stringify(payload)}`
      );
    }
  });

  await t.test('5. Función verifyToken - Decodificación exitosa de token vigente', () => {
    const userPayload = {
      id: 55,
      email: 'admin@mariscalcaceres.edu.pe',
      role: 'ADMIN'
    };

    const token = generateToken(userPayload);
    const decoded = verifyToken(token);

    assert.equal(decoded.id, userPayload.id, 'El ID decodificado debe coincidir con el payload original');
    assert.equal(decoded.email, userPayload.email, 'El email decodificado debe coincidir');
    assert.equal(decoded.role, userPayload.role, 'El rol decodificado debe coincidir');
    assert.ok(typeof decoded.iat === 'number', 'El token debe incluir claim iat (issued at)');
    assert.ok(typeof decoded.exp === 'number', 'El token debe incluir claim exp (expiration)');
  });

  await t.test('6. Función verifyToken - Rechazo con AppError (401) ante token adulterado o inválido', () => {
    const validToken = generateToken({ id: 1, email: 'usuario@correo.com' });
    const tamperedToken = validToken.slice(0, -6) + 'abcdef';

    assert.throws(
      () => verifyToken(tamperedToken),
      (err) => {
        return err instanceof AppError && err.statusCode === 401 && err.message.includes('inválido');
      },
      'Debe lanzar AppError 401 ante token adulterado'
    );

    const invalidInputs = ['', '   ', 'token-invalido', null, undefined, 12345];
    for (const input of invalidInputs) {
      assert.throws(
        () => verifyToken(input),
        (err) => {
          return err instanceof AppError && err.statusCode === 401;
        },
        `Debe lanzar AppError 401 ante entrada no válida: ${JSON.stringify(input)}`
      );
    }
  });

  await t.test('7. Función verifyToken - Rechazo con AppError (401) ante token expirado', async () => {
    const expiredToken = generateToken(
      { id: 99, email: 'expirado@correo.com' },
      { expiresIn: '1ms' }
    );

    // Esperar a que el token expire
    await new Promise((resolve) => setTimeout(resolve, 25));

    assert.throws(
      () => verifyToken(expiredToken),
      (err) => {
        return err instanceof AppError && err.statusCode === 401 && err.message.includes('expirado');
      },
      'Debe lanzar AppError 401 ante token expirado'
    );
  });
});
