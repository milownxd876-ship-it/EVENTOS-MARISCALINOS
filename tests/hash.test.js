import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, comparePassword, SALT_ROUNDS } from '../src/utils/hash.js';

test('Módulo Criptográfico de Contraseñas (src/utils/hash.js)', async (t) => {
  await t.test('1. Configuración de constantes de seguridad (RNF-01)', () => {
    assert.equal(SALT_ROUNDS, 10, 'SALT_ROUNDS debe estar configurado en 10 según RNF-01');
  });

  await t.test('2. Función hashPassword - Generación segura de hash', async () => {
    const plainPassword = 'Password123!';
    const hash = await hashPassword(plainPassword);

    assert.ok(typeof hash === 'string', 'El hash generado debe ser un string');
    assert.match(hash, /^\$2[abxy]?\$\d{2}\$/, 'El hash debe cumplir con el formato estándar de bcrypt');
    assert.notEqual(hash, plainPassword, 'El hash nunca debe ser igual a la contraseña en texto plano');

    // Dos hashes de la misma contraseña deben ser diferentes debido a la sal única
    const hash2 = await hashPassword(plainPassword);
    assert.notEqual(hash, hash2, 'Cada hash debe incluir una sal aleatoria independiente');
  });

  await t.test('3. Función hashPassword - Validación de entradas inválidas', async () => {
    const invalidInputs = ['', '   ', null, undefined, 12345, {}, []];

    for (const input of invalidInputs) {
      await assert.rejects(
        async () => {
          await hashPassword(input);
        },
        {
          name: 'Error',
          message: 'La contraseña debe ser una cadena de texto no vacía.',
        },
        `Debe rechazar la entrada inválida: ${JSON.stringify(input)}`,
      );
    }
  });

  await t.test('4. Función comparePassword - Validación de credenciales', async () => {
    const plainPassword = 'MiContraseñaSegura_2026';
    const hash = await hashPassword(plainPassword);

    // Contraseña correcta
    const coincide = await comparePassword(plainPassword, hash);
    assert.equal(coincide, true, 'Debe retornar true cuando la contraseña coincide con el hash');

    // Contraseña incorrecta
    const noCoincide = await comparePassword('ContraseñaErronea', hash);
    assert.equal(noCoincide, false, 'Debe retornar false cuando la contraseña no coincide');
  });

  await t.test('5. Función comparePassword - Manejo de parámetros ausentes o inválidos', async () => {
    const hashValido = await hashPassword('clave');

    assert.equal(await comparePassword('', hashValido), false);
    assert.equal(await comparePassword(null, hashValido), false);
    assert.equal(await comparePassword(undefined, hashValido), false);
    assert.equal(await comparePassword('clave', ''), false);
    assert.equal(await comparePassword('clave', null), false);
    assert.equal(await comparePassword('clave', undefined), false);
    assert.equal(await comparePassword(null, null), false);
  });

  await t.test('6. Simulación Flujo RF-01 (Registro) y RF-02 (Inicio de Sesión)', async () => {
    // --- RF-01: Registro de usuario ---
    const contrasenaRegistro = 'EstudianteMariscalino#2026';
    const passwordHashGuardado = await hashPassword(contrasenaRegistro);

    // Verificamos que simulamos la persistencia en BD
    assert.ok(passwordHashGuardado);
    assert.notEqual(passwordHashGuardado, contrasenaRegistro);

    // --- RF-02: Intento de inicio de sesión exitoso ---
    const credencialLoginValida = 'EstudianteMariscalino#2026';
    const loginExitoso = await comparePassword(credencialLoginValida, passwordHashGuardado);
    assert.equal(loginExitoso, true, 'El login debe ser exitoso con la credencial correcta');

    // --- RF-02: Intento de inicio de sesión fallido ---
    const credencialLoginInvalida = 'PasswordIncorrecto!';
    const loginFallido = await comparePassword(credencialLoginInvalida, passwordHashGuardado);
    assert.equal(loginFallido, false, 'El login debe ser rechazado con credenciales erróneas');
  });
});
