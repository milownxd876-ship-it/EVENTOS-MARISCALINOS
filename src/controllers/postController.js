/**
 * Controlador de publicaciones para la gestión de estados, feeds con filtrado
 * de privacidad y eliminación segura bajo control de propiedad (RN-03).
 *
 * Aplica el Principio de Responsabilidad Única (SRP), validación rigurosa de entradas,
 * protección de recursos ajenos (403 Forbidden) y formato estandarizado JSON.
 *
 * @module controllers/postController
 */

import {
  createPost,
  getVisiblePostsForUser,
  findPostById,
  deletePostById,
} from '../models/postModel.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Constante global con los niveles de privacidad permitidos para publicaciones escolares.
 */
export const ALLOWED_VISIBILITIES = ['PUBLIC', 'FRIENDS', 'PRIVATE'];

/**
 * Crea una nueva publicación vinculada al usuario autenticado (RF-03, RF-04).
 *
 * @function createNewPost
 * @route POST /api/v1/posts
 */
export const createNewPost = asyncHandler(async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('Usuario no autenticado o sesión inválida.', 401);
  }

  const { content, visibility } = req.body || {};

  if (!content || typeof content !== 'string') {
    throw new AppError('El contenido de la publicación es obligatorio y debe ser texto.', 400);
  }

  const trimmedContent = content.trim();

  if (trimmedContent.length === 0 || trimmedContent.length > 1000) {
    throw new AppError('El contenido de la publicación debe tener entre 1 y 1000 caracteres.', 400);
  }

  // Asignar visibilidad por defecto ('PUBLIC') si no se envía
  const rawVisibility = visibility ? String(visibility).trim().toUpperCase() : 'PUBLIC';

  if (!ALLOWED_VISIBILITIES.includes(rawVisibility)) {
    throw new AppError(
      `Nivel de visibilidad inválido. Debe ser: ${ALLOWED_VISIBILITIES.join(', ')}`,
      400
    );
  }

  const post = await createPost({
    userId,
    content: trimmedContent,
    visibility: rawVisibility,
  });

  return sendSuccess(res, 201, { post });
});

/**
 * Obtiene el feed personalizado de publicaciones para el usuario autenticado (RF-04).
 * Recupera únicamente publicaciones públicas, propias o de amigos confirmados.
 *
 * @function getFeed
 * @route GET /api/v1/posts
 */
export const getFeed = asyncHandler(async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('Usuario no autenticado o sesión inválida.', 401);
  }

  const posts = await getVisiblePostsForUser(userId);

  return sendSuccess(res, 200, { posts });
});

/**
 * Elimina una publicación por su identificador único asegurando control de propiedad (RF-03, RN-03).
 *
 * @function removePost
 * @route DELETE /api/v1/posts/:id
 */
export const removePost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const postId = Number(id);

  if (!Number.isInteger(postId) || postId <= 0) {
    throw new AppError('Identificador de publicación inválido.', 400);
  }

  const currentUserId = req.user?.id ? Number(req.user.id) : null;

  if (!currentUserId) {
    throw new AppError('Usuario no autenticado o sesión inválida.', 401);
  }

  // 1. Verificación de existencia del recurso
  const post = await findPostById(postId);

  if (!post) {
    throw new AppError('Publicación no encontrada.', 404);
  }

  // 2. Regla de Negocio RN-03 (Control estricto de propiedad)
  if (Number(post.user_id) !== currentUserId) {
    throw new AppError('No tienes permiso para eliminar esta publicación.', 403);
  }

  // 3. Eliminación efectiva del recurso
  await deletePostById(postId);

  return sendSuccess(res, 200, {
    message: 'Publicación eliminada exitosamente.',
  });
});

export default {
  ALLOWED_VISIBILITIES,
  createNewPost,
  getFeed,
  removePost,
};
