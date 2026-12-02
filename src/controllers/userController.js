/**
 * Controlador de usuarios para la gestión de perfiles, búsquedas y relaciones de amistad.
 *
 * Aplica el Principio de Responsabilidad Única (SRP), control de propiedad de modificación (RN-03),
 * protección estricta de la privacidad de los estudiantes (ocultamiento de email a terceros)
 * y entrega de respuestas HTTP homogéneas bajo el estándar JSON del sistema.
 *
 * @module controllers/userController
 */

import {
  findUserById,
  updateUserProfile,
  searchUsersByName,
  addFriend,
} from '../models/userModel.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Obtiene el perfil completo del usuario autenticado (incluye email).
 *
 * @function getMyProfile
 * @route GET /api/v1/users/me
 */
export const getMyProfile = asyncHandler(async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('Usuario no autenticado o sesión inválida.', 401);
  }

  const user = await findUserById(userId);

  if (!user) {
    throw new AppError('Usuario no encontrado.', 404);
  }

  return sendSuccess(res, 200, { user });
});

/**
 * Actualiza el perfil público (nombre completo) del usuario autenticado (RN-03).
 *
 * @function updateMyProfile
 * @route PATCH /api/v1/users/me o PUT /api/v1/users/me
 */
export const updateMyProfile = asyncHandler(async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('Usuario no autenticado o sesión inválida.', 401);
  }

  const { fullName } = req.body || {};

  if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 3) {
    throw new AppError('El nombre completo es obligatorio y debe tener al menos 3 caracteres.', 400);
  }

  const updatedUser = await updateUserProfile(userId, { fullName: fullName.trim() });

  if (!updatedUser) {
    throw new AppError('Usuario no encontrado.', 404);
  }

  return sendSuccess(res, 200, { user: updatedUser });
});

/**
 * Consulta el perfil de un usuario por su identificador numérico.
 * Aplica la política de privacidad: si el perfil pertenece a un tercero, omite estrictamente el correo electrónico.
 *
 * @function getUserProfileById
 * @route GET /api/v1/users/:id
 */
export const getUserProfileById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const targetId = Number(id);

  if (!Number.isInteger(targetId) || targetId <= 0) {
    throw new AppError('Identificador de usuario inválido.', 400);
  }

  const user = await findUserById(targetId);

  if (!user) {
    throw new AppError('Usuario no encontrado.', 404);
  }

  // Comprobar si el perfil consultado pertenece al usuario solicitante
  const isOwnProfile = req.user?.id && Number(req.user.id) === targetId;

  if (isOwnProfile) {
    return sendSuccess(res, 200, { user });
  }

  // Sanitización de privacidad: ocultar correo electrónico para perfiles de terceros
  const publicProfile = {
    id: user.id,
    fullName: user.fullName,
    full_name: user.full_name,
    created_at: user.created_at,
  };

  return sendSuccess(res, 200, { user: publicProfile });
});

/**
 * Búsqueda de usuarios registrados por coincidencia parcial de nombre en el directorio escolar.
 * Excluye al usuario solicitante y sanitiza los resultados (sin emails ni credenciales).
 *
 * @function searchUsers
 * @route GET /api/v1/users/search
 */
export const searchUsers = asyncHandler(async (req, res) => {
  const q = typeof req.query?.q === 'string' ? req.query.q.trim() : '';

  if (!q || q.length === 0) {
    return sendSuccess(res, 200, { users: [] });
  }

  const currentUserId = req.user?.id ? Number(req.user.id) : 0;
  const rawUsers = await searchUsersByName(q, currentUserId);

  // Sanitización de privacidad en el directorio
  const users = rawUsers.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    full_name: u.full_name,
    created_at: u.created_at,
  }));

  return sendSuccess(res, 200, { users });
});

/**
 * Registra un vínculo de amistad hacia otro usuario registrado.
 * Valida la existencia del destinatario, prohíbe la auto-vinculación y persiste en la tabla 'friends'.
 *
 * @function connectFriend
 * @route POST /api/v1/users/friends/:id o POST /api/v1/users/friends con body { friendId }
 */
export const connectFriend = asyncHandler(async (req, res) => {
  const friendIdParam = req.params?.id ?? req.body?.friendId;
  const friendId = Number(friendIdParam);

  if (!Number.isInteger(friendId) || friendId <= 0) {
    throw new AppError('Identificador de amigo inválido.', 400);
  }

  const currentUserId = req.user?.id ? Number(req.user.id) : null;

  if (!currentUserId) {
    throw new AppError('Usuario no autenticado.', 401);
  }

  if (currentUserId === friendId) {
    throw new AppError('No puedes agregarte a ti mismo como contacto.', 400);
  }

  const targetUser = await findUserById(friendId);

  if (!targetUser) {
    throw new AppError('El usuario que deseas agregar no existe.', 404);
  }

  await addFriend(currentUserId, friendId);

  return sendSuccess(res, 201, {
    message: 'Vínculo de amistad registrado exitosamente.',
    friendId,
  });
});

export default {
  getMyProfile,
  updateMyProfile,
  getUserProfileById,
  searchUsers,
  connectFriend,
};
