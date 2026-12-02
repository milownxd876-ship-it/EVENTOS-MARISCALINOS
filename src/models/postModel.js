/**
 * Modelo de datos para la entidad de Publicaciones ('posts') sobre SQLite3.
 *
 * Encapsula las operaciones de persistencia, consulta individual, eliminación y obtención
 * del feed de publicaciones con filtrado estricto de visibilidad (PUBLIC, FRIENDS, PRIVATE)
 * implementado directamente a nivel de consulta SQL con sentencias preparadas.
 *
 * @module models/postModel
 */

import { db } from '../config/database.js';
import { AppError } from '../utils/AppError.js';

/**
 * Niveles válidos de visibilidad para publicaciones en el sistema escolar.
 */
const VALID_VISIBILITIES = ['PUBLIC', 'FRIENDS', 'PRIVATE'];

/**
 * Inserta una nueva publicación en la base de datos y retorna el registro creado con el nombre del autor.
 *
 * @async
 * @function createPost
 * @param {Object} postData - Datos de la publicación a crear.
 * @param {number|string} postData.userId - Identificador del usuario autor.
 * @param {string} postData.content - Contenido de texto de la publicación.
 * @param {string} [postData.visibility='PUBLIC'] - Nivel de visibilidad ('PUBLIC', 'FRIENDS', 'PRIVATE').
 * @returns {Promise<Object>} Registro de la publicación creada incluyendo 'author_name'.
 * @throws {AppError} Si los campos obligatorios están ausentes o la visibilidad es inválida.
 */
export async function createPost({ userId, content, visibility = 'PUBLIC' }) {
  const numericUserId = Number(userId);

  if (!numericUserId || !Number.isInteger(numericUserId) || numericUserId <= 0) {
    throw new AppError('El identificador de usuario es obligatorio y debe ser válido.', 400);
  }

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    throw new AppError('El contenido de la publicación no puede estar vacío.', 400);
  }

  const normalizedVisibility = (visibility || 'PUBLIC').toUpperCase().trim();

  if (!VALID_VISIBILITIES.includes(normalizedVisibility)) {
    throw new AppError(`Nivel de visibilidad inválido. Debe ser: ${VALID_VISIBILITIES.join(', ')}`, 400);
  }

  const trimmedContent = content.trim();

  // Inserción parametrizada contra Inyección SQL
  const insertStmt = db.prepare(`
    INSERT INTO posts (user_id, content, visibility)
    VALUES (?, ?, ?)
  `);

  const info = insertStmt.run(numericUserId, trimmedContent, normalizedVisibility);
  const postId = Number(info.lastInsertRowid);

  // Recuperar el registro insertado junto con el nombre del autor
  return await findPostById(postId);
}

/**
 * Obtiene el feed de publicaciones visibles para un usuario determinado según los 3 niveles de privacidad (RF-04):
 * 1. PUBLIC: Visible para cualquier usuario.
 * 2. Propio (posts.user_id = requesterUserId): Todas las publicaciones del propio usuario (incluyendo PRIVATE).
 * 3. FRIENDS: Publicaciones visibles únicamente si el autor está vinculado con el solicitante en la tabla 'friends' con estado 'ACCEPTED'.
 *
 * @async
 * @function getVisiblePostsForUser
 * @param {number|string} requesterUserId - Identificador del usuario que solicita el feed.
 * @returns {Promise<Array<Object>>} Lista de publicaciones visibles ordenadas cronológicamente (DESC).
 */
export async function getVisiblePostsForUser(requesterUserId) {
  const validRequesterId = Number(requesterUserId) || 0;

  const stmt = db.prepare(`
    SELECT 
      posts.id, 
      posts.user_id, 
      users.full_name AS author_name, 
      posts.content, 
      posts.visibility, 
      posts.created_at
    FROM posts
    INNER JOIN users ON posts.user_id = users.id
    WHERE posts.visibility = 'PUBLIC'
       OR posts.user_id = ?
       OR (
         posts.visibility = 'FRIENDS' 
         AND posts.user_id IN (
           SELECT friend_id FROM friends WHERE user_id = ? AND status = 'ACCEPTED'
         )
       )
    ORDER BY posts.created_at DESC, posts.id DESC
  `);

  const rows = stmt.all(validRequesterId, validRequesterId);

  return rows.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    userId: row.user_id,
    author_name: row.author_name,
    authorName: row.author_name,
    content: row.content,
    visibility: row.visibility,
    created_at: row.created_at,
  }));
}

/**
 * Busca una publicación por su identificador único (id).
 *
 * @async
 * @function findPostById
 * @param {number|string} postId - Identificador único de la publicación.
 * @returns {Promise<Object|null>} Objeto de la publicación encontrada o null si no existe.
 */
export async function findPostById(postId) {
  const numericId = Number(postId);

  if (!numericId || !Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const stmt = db.prepare(`
    SELECT 
      posts.id, 
      posts.user_id, 
      users.full_name AS author_name, 
      posts.content, 
      posts.visibility, 
      posts.created_at
    FROM posts
    INNER JOIN users ON posts.user_id = users.id
    WHERE posts.id = ?
    LIMIT 1
  `);

  const row = stmt.get(numericId);

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    user_id: row.user_id,
    userId: row.user_id,
    author_name: row.author_name,
    authorName: row.author_name,
    content: row.content,
    visibility: row.visibility,
    created_at: row.created_at,
  };
}

/**
 * Elimina una publicación de la base de datos por su identificador.
 *
 * @async
 * @function deletePostById
 * @param {number|string} postId - Identificador único de la publicación a eliminar.
 * @returns {Promise<boolean>} True si la publicación fue eliminada, false si no existía.
 */
export async function deletePostById(postId) {
  const numericId = Number(postId);

  if (!numericId || !Number.isInteger(numericId) || numericId <= 0) {
    return false;
  }

  const stmt = db.prepare('DELETE FROM posts WHERE id = ?');
  const info = stmt.run(numericId);

  return info.changes > 0;
}

export default {
  createPost,
  getVisiblePostsForUser,
  findPostById,
  deletePostById,
};
