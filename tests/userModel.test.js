import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase } from '../src/config/initDb.js';
import {
  createUser,
  findUserById,
  updateUserProfile,
  searchUsersByName,
  addFriend,
  areFriends,
} from '../src/models/userModel.js';
import { AppError } from '../src/utils/AppError.js';

// Inicializar esquema SQLite antes de las pruebas
initializeDatabase();

test('Modelo de Usuario y Relaciones (src/models/userModel.js)', async (t) => {
  const ts = Date.now();
  const user1 = await createUser({
    fullName: `Estudiante Uno_${ts}`,
    email: `estudiante1_${ts}@mariscalcaceres.edu.pe`,
    passwordHash: 'hash_seguro_1',
  });

  const user2 = await createUser({
    fullName: `Estudiante Dos_${ts}`,
    email: `estudiante2_${ts}@mariscalcaceres.edu.pe`,
    passwordHash: 'hash_seguro_2',
  });

  const user3 = await createUser({
    fullName: `Estudiante Tres_${ts}`,
    email: `estudiante3_${ts}@mariscalcaceres.edu.pe`,
    passwordHash: 'hash_seguro_3',
  });

  await t.test('1. updateUserProfile - Actualización exitosa y omisión de password_hash', async () => {
    const updatedName = `Estudiante Uno Renombrado_${ts}`;
    const result = await updateUserProfile(user1.id, { fullName: updatedName });

    assert.ok(result, 'Debe retornar el usuario actualizado');
    assert.equal(result.id, user1.id);
    assert.equal(result.fullName, updatedName);
    assert.equal(result.full_name, updatedName);
    assert.equal(result.password_hash, undefined, 'Nunca debe exponerse password_hash');

    // Confirmar persistencia en base de datos
    const fromDb = await findUserById(user1.id);
    assert.equal(fromDb.fullName, updatedName);
    assert.equal(fromDb.password_hash, undefined);
  });

  await t.test('2. updateUserProfile - Validación de entradas y usuario inexistente', async () => {
    // Validación de campo requerido
    await assert.rejects(
      async () => updateUserProfile(user1.id, { fullName: '' }),
      (err) => err instanceof AppError && err.statusCode === 400
    );

    await assert.rejects(
      async () => updateUserProfile(user1.id, { fullName: null }),
      (err) => err instanceof AppError && err.statusCode === 400
    );

    // Usuario inexistente
    const notFound = await updateUserProfile(9999999, { fullName: 'Fantasma' });
    assert.equal(notFound, null, 'Debe retornar null cuando el usuario no existe');
  });

  await t.test('3. searchUsersByName - Búsqueda con coincidencias y exclusión del solicitante', async () => {
    // Buscar usuarios con prefijo común
    const results = await searchUsersByName(`Estudiante`, user1.id);

    assert.ok(Array.isArray(results), 'Debe retornar un arreglo');
    assert.ok(results.length >= 2, 'Debe encontrar al menos user2 y user3');

    // Verificar exclusión de user1 (el consultante)
    const containsSelf = results.some((u) => u.id === user1.id);
    assert.equal(containsSelf, false, 'No debe incluir al usuario que busca (excludeUserId)');

    // Verificar que ninguno exponga password_hash
    for (const u of results) {
      assert.equal(u.password_hash, undefined, 'Ningún resultado debe contener password_hash');
      assert.ok(u.fullName && u.email);
    }

    // Búsqueda vacía
    const emptyResults = await searchUsersByName('', user1.id);
    assert.deepEqual(emptyResults, []);
  });

  await t.test('4. addFriend y areFriends - Creación y verificación de amistad mutua', async () => {
    // Antes de ser amigos
    const friendsBefore = await areFriends(user1.id, user2.id);
    assert.equal(friendsBefore, false, 'No deben ser amigos inicialmente');

    // Agregar amigo
    const added = await addFriend(user1.id, user2.id);
    assert.equal(added, true, 'addFriend debe retornar true');

    // Comprobar reciprocidad simétrica
    const areFriends1to2 = await areFriends(user1.id, user2.id);
    const areFriends2to1 = await areFriends(user2.id, user1.id);
    assert.equal(areFriends1to2, true, 'user1 y user2 deben ser amigos');
    assert.equal(areFriends2to1, true, 'user2 y user1 deben ser amigos (bidireccional)');

    // Comprobar que no son amigos con user3
    const friendsWithUser3 = await areFriends(user1.id, user3.id);
    assert.equal(friendsWithUser3, false, 'user1 y user3 no deben ser amigos');

    // Idempotencia: volver a agregar no lanza error ni altera el estado
    const addedAgain = await addFriend(user1.id, user2.id);
    assert.equal(addedAgain, true, 'La inserción idempotente debe ser exitosa');
    assert.equal(await areFriends(user1.id, user2.id), true);
  });

  await t.test('5. addFriend y areFriends - Manejo de casos borde y auto-amistad', async () => {
    // Auto-amistad
    const selfFriend = await addFriend(user1.id, user1.id);
    assert.equal(selfFriend, false, 'No debe permitir agregarse como amigo a uno mismo');

    const areSelfFriends = await areFriends(user1.id, user1.id);
    assert.equal(areSelfFriends, false, 'areFriends consigo mismo debe retornar false');

    // IDs inexistentes o nulos
    assert.equal(await addFriend(null, user2.id), false);
    assert.equal(await areFriends(null, user2.id), false);
    assert.equal(await areFriends(user1.id, 9999999), false);
  });
});
