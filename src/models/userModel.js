/**
 * Modelo de datos para la entidad de Usuarios ('users') y Amistades ('friends') sobre SQLite3.
 *
 * Encapsula las operaciones de consulta, persistencia, actualización de perfiles
 * y gestión de vínculos de amistad, garantizando sentencias SQL preparadas contra inyección
 * y omitiendo en todo momento la columna sensible password_hash (SRP).
 *
 * @module models/userModel
 */

import { db } from '../config/database.js';
import { AppError } from '../utils/AppError.js';

/**
 * Busca un usuario en la base de datos por su correo electrónico.
 *
 * @async
 * @function findUserByEmail
 * @param {string} email - Correo electrónico del usuario a buscar.
 * @returns {Promise<Object|null>} Objeto usuario encontrado (incluye password_hash) o null si no existe.
 */
export async function findUserByEmail(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const stmt = db.prepare('SELECT id, full_name, email, password_hash, created_at FROM users WHERE LOWER(email) = ? LIMIT 1');
  const user = stmt.get(normalizedEmail);

  return user || null;
}

/**
 * Busca un usuario por su identificador único (id).
 *
 * @async
 * @function findUserById
 * @param {number|string} id - Identificador único del usuario.
 * @returns {Promise<Object|null>} Objeto usuario encontrado sin datos sensibles o null si no existe.
 */
export async function findUserById(id) {
  if (!id) return null;

  const stmt = db.prepare('SELECT id, full_name, email, created_at FROM users WHERE id = ? LIMIT 1');
  const user = stmt.get(id);

  if (!user) return null;

  return {
    id: user.id,
    fullName: user.full_name,
    full_name: user.full_name,
    email: user.email,
    created_at: user.created_at,
  };
}

/**
 * Inserta un nuevo usuario en la base de datos SQLite.
 *
 * @async
 * @function createUser
 * @param {Object} userData - Datos del usuario a registrar.
 * @param {string} userData.fullName - Nombre completo del usuario.
 * @param {string} userData.email - Correo electrónico único.
 * @param {string} userData.passwordHash - Hash seguro de la contraseña.
 * @returns {Promise<Object>} Datos del nuevo usuario persistido (sin password_hash).
 * @throws {AppError} Si el correo ya existe o la inserción viola restricciones de integridad.
 */
export async function createUser({ fullName, email, passwordHash }) {
  if (!fullName || !email || !passwordHash) {
    throw new AppError('Todos los campos son obligatorios para crear el usuario.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = fullName.trim();

  try {
    const stmt = db.prepare(`
      INSERT INTO users (full_name, email, password_hash)
      VALUES (?, ?, ?)
    `);

    const result = stmt.run(trimmedName, normalizedEmail, passwordHash);
    const userId = Number(result.lastInsertRowid);

    return await findUserById(userId);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint failed')) {
      throw new AppError('El correo electrónico ya está registrado en el sistema.', 409);
    }
    throw error;
  }
}

/**
 * Actualiza el perfil público de un usuario (nombre completo).
 *
 * @async
 * @function updateUserProfile
 * @param {number|string} userId - Identificador único del usuario a actualizar.
 * @param {Object} profileData - Datos de perfil a modificar.
 * @param {string} profileData.fullName - Nuevo nombre completo del usuario.
 * @returns {Promise<Object|null>} Perfil actualizado sin password_hash, o null si el usuario no existe.
 */
export async function updateUserProfile(userId, { fullName }) {
  if (!userId || !fullName || typeof fullName !== 'string' || fullName.trim().length === 0) {
    throw new AppError('El nombre completo es obligatorio para actualizar el perfil.', 400);
  }

  const trimmedName = fullName.trim();
  const stmt = db.prepare('UPDATE users SET full_name = ? WHERE id = ?');
  const info = stmt.run(trimmedName, userId);

  if (info.changes === 0) {
    return null;
  }

  return await findUserById(userId);
}

/**
 * Busca usuarios registrados por coincidencia parcial de nombre, excluyendo al usuario solicitante.
 *
 * @async
 * @function searchUsersByName
 * @param {string} query - Término de búsqueda por nombre.
 * @param {number|string} [excludeUserId=0] - Identificador del usuario a omitir en los resultados.
 * @returns {Promise<Array<Object>>} Lista de hasta 20 usuarios encontrados (sin password_hash).
 */
export async function searchUsersByName(query, excludeUserId = 0) {
  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return [];
  }

  const searchPattern = `%${query.trim()}%`;
  const stmt = db.prepare(`
    SELECT id, full_name, email, created_at
    FROM users
    WHERE full_name LIKE ? AND id != ?
    LIMIT 20
  `);

  const rows = stmt.all(searchPattern, excludeUserId ?? 0);

  return rows.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    full_name: r.full_name,
    email: r.email,
    created_at: r.created_at,
  }));
}

/**
 * Inserta un vínculo de amistad bidireccional entre dos usuarios de forma idempotente en la tabla 'friends'.
 *
 * @async
 * @function addFriend
 * @param {number|string} userId - Identificador del usuario que solicita o inicia la relación.
 * @param {number|string} friendId - Identificador del usuario amigo.
 * @returns {Promise<boolean>} True si la operación se ejecutó correctamente.
 */
export async function addFriend(userId, friendId) {
  if (!userId || !friendId || userId === friendId) {
    return false;
  }

  const stmt = db.prepare(`
    INSERT OR IGNORE INTO friends (user_id, friend_id, status)
    VALUES (?, ?, 'ACCEPTED')
  `);

  // Relación bidireccional idempotente para permitir consultas simétricas directas
  stmt.run(userId, friendId);
  stmt.run(friendId, userId);

  return true;
}

/**
 * Verifica si existe un vínculo de amistad activo ('ACCEPTED') entre dos usuarios.
 *
 * @async
 * @function areFriends
 * @param {number|string} userId - Identificador del primer usuario.
 * @param {number|string} targetUserId - Identificador del segundo usuario.
 * @returns {Promise<boolean>} True si existe la relación de amistad activa, false en caso contrario.
 */
export async function areFriends(userId, targetUserId) {
  if (!userId || !targetUserId || userId === targetUserId) {
    return false;
  }

  const stmt = db.prepare(`
    SELECT 1 FROM friends
    WHERE user_id = ? AND friend_id = ? AND status = 'ACCEPTED'
    LIMIT 1
  `);

  const result = stmt.get(userId, targetUserId);

  return Boolean(result);
}

export default {
  findUserByEmail,
  findUserById,
  createUser,
  updateUserProfile,
  searchUsersByName,
  addFriend,
  areFriends,
};
