import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { initializeDatabase } from '../src/config/initDb.js';

test('SQLite3 Schema Initialization & Constraints Verification', async (t) => {
  let memDb;

  t.beforeEach(() => {
    // Usar base de datos en memoria para pruebas limpias y aisladas
    memDb = new DatabaseSync(':memory:');
    memDb.exec('PRAGMA foreign_keys = ON;');
  });

  t.afterEach(() => {
    memDb.close();
  });

  await t.test('1. Inicialización idempotente y verificación en sqlite_master', async () => {
    const res = await initializeDatabase(memDb);
    assert.equal(res.ok, true);
    assert.deepEqual(res.tables, ['users', 'posts', 'friends']);

    // Comprobar presencia de las tres tablas en el catálogo de SQLite
    const query = memDb.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('users', 'posts', 'friends') ORDER BY name",
    );
    const tables = query.all().map((r) => r.name);
    assert.deepEqual(tables, ['friends', 'posts', 'users']);

    // Reejecutar para verificar idempotencia
    const res2 = await initializeDatabase(memDb);
    assert.equal(res2.ok, true);
  });

  await t.test('2. Restricciones de la tabla users (id, email UNIQUE, campos NOT NULL)', async () => {
    await initializeDatabase(memDb);

    // Inserción válida
    memDb.prepare(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
    ).run('Juan Pérez', 'juan@example.com', 'hashed_pwd_123');

    const user = memDb.prepare('SELECT * FROM users WHERE email = ?').get('juan@example.com');
    assert.ok(user);
    assert.equal(user.id, 1);
    assert.equal(user.full_name, 'Juan Pérez');
    assert.ok(user.created_at);

    // Inserción duplicada de email (debe fallar)
    assert.throws(
      () => {
        memDb.prepare(
          'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
        ).run('Otro Juan', 'juan@example.com', 'hashed_pwd_456');
      },
      /UNIQUE constraint failed: users\.email/,
    );
  });

  await t.test('3. Restricciones de la tabla posts (CHECK visibility, ON DELETE CASCADE)', async () => {
    await initializeDatabase(memDb);

    // Crear usuario
    const userRes = memDb.prepare(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
    ).run('Ana Torres', 'ana@example.com', 'hash_ana');
    const userId = Number(userRes.lastInsertRowid);

    // Visibilidad válida por defecto y explícita
    memDb.prepare('INSERT INTO posts (user_id, content) VALUES (?, ?)').run(userId, 'Post público default');
    memDb.prepare('INSERT INTO posts (user_id, content, visibility) VALUES (?, ?, ?)').run(userId, 'Post amigos', 'FRIENDS');
    memDb.prepare('INSERT INTO posts (user_id, content, visibility) VALUES (?, ?, ?)').run(userId, 'Post privado', 'PRIVATE');

    const posts = memDb.prepare('SELECT * FROM posts WHERE user_id = ?').all(userId);
    assert.equal(posts.length, 3);
    assert.equal(posts[0].visibility, 'PUBLIC');

    // Visibilidad inválida (debe violar CHECK)
    assert.throws(
      () => {
        memDb.prepare('INSERT INTO posts (user_id, content, visibility) VALUES (?, ?, ?)').run(userId, 'Post inválido', 'INVALID_VISIBILITY');
      },
      /CHECK constraint failed/,
    );

    // Eliminación en cascada al borrar el usuario
    memDb.prepare('DELETE FROM users WHERE id = ?').run(userId);
    const postsAfter = memDb.prepare('SELECT * FROM posts WHERE user_id = ?').all(userId);
    assert.equal(postsAfter.length, 0);
  });

  await t.test('4. Restricciones de la tabla friends (CHECK status, UNIQUE(user_id, friend_id), ON DELETE CASCADE)', async () => {
    await initializeDatabase(memDb);

    // Crear dos usuarios
    const u1 = Number(memDb.prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)').run('User 1', 'u1@test.com', 'h1').lastInsertRowid);
    const u2 = Number(memDb.prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)').run('User 2', 'u2@test.com', 'h2').lastInsertRowid);

    // Inserción de relación válida (status default 'ACCEPTED')
    memDb.prepare('INSERT INTO friends (user_id, friend_id) VALUES (?, ?)').run(u1, u2);
    const friendRel = memDb.prepare('SELECT * FROM friends WHERE user_id = ? AND friend_id = ?').get(u1, u2);
    assert.ok(friendRel);
    assert.equal(friendRel.status, 'ACCEPTED');

    // Inserción duplicada de la misma pareja (debe violar UNIQUE)
    assert.throws(
      () => {
        memDb.prepare('INSERT INTO friends (user_id, friend_id) VALUES (?, ?)').run(u1, u2);
      },
      /UNIQUE constraint failed: friends\.user_id, friends\.friend_id/,
    );

    // Estado inválido en status (debe violar CHECK)
    assert.throws(
      () => {
        memDb.prepare('INSERT INTO friends (user_id, friend_id, status) VALUES (?, ?, ?)').run(u2, u1, 'REJECTED');
      },
      /CHECK constraint failed/,
    );

    // Eliminación en cascada cuando se borra uno de los usuarios
    memDb.prepare('DELETE FROM users WHERE id = ?').run(u1);
    const friendsAfter = memDb.prepare('SELECT * FROM friends WHERE user_id = ? OR friend_id = ?').all(u1, u1);
    assert.equal(friendsAfter.length, 0);
  });
});
