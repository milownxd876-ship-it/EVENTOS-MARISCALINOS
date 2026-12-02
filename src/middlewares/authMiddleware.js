/**
 * Middleware de Autenticación y Verificación de Sesión para rutas protegidas.
 *
 * Intercepta las solicitudes HTTP hacia endpoints restringidos, valida el token JWT
 * enviado en la cabecera Authorization (esquema Bearer), comprueba la persistencia
 * del usuario en la base de datos e inyecta la identidad en req.user (RN-02).
 *
 * @module middlewares/authMiddleware
 */

import { verifyToken } from '../utils/token.js';
import { findUserById } from '../models/userModel.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Middleware para autenticar solicitudes mediante token JWT en cabecera HTTP.
 *
 * 1. Verifica la presencia de la cabecera Authorization con formato 'Bearer <token>'.
 * 2. Decodifica y valida firma y vigencia con verifyToken(token).
 * 3. Confirma la existencia del usuario activo en SQLite mediante findUserById.
 * 4. Adjunta la identidad segura en req.user y cede el control a next().
 *
 * @function authenticateToken
 * @param {Object} req - Objeto de solicitud de Express.
 * @param {Object} res - Objeto de respuesta de Express.
 * @param {Function} next - Función callback para continuar en la cadena de middleware.
 * @throws {AppError} Con código 401 si falta el token, es inválido, expiró o el usuario no existe.
 */
export const authenticateToken = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  // Validar presencia y formato de la cabecera Authorization
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Acceso no autorizado. Token no proporcionado o formato inválido.', 401);
  }

  // Extraer cadena de token después de 'Bearer '
  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Acceso no autorizado. Token no proporcionado o formato inválido.', 401);
  }

  // Validar criptográficamente el token (lanza AppError 401 si expiró o es corrupto)
  const decoded = verifyToken(token);

  const userId = decoded.userId ?? decoded.id;
  if (!userId) {
    throw new AppError('Token de autenticación inválido o sin identificador de usuario.', 401);
  }

  // Verificar persistencia y vigencia de la cuenta del usuario en base de datos
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError('El usuario asociado a este token ya no existe en el sistema.', 401);
  }

  // Inyectar datos del usuario autenticado en la petición (omitiendo datos sensibles)
  req.user = {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    full_name: user.full_name,
  };

  return next();
});

export default authenticateToken;
