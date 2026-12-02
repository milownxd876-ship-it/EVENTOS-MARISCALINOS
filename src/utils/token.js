/**
 * Módulo de utilidades criptográficas para gestión, firma y verificación de JSON Web Tokens (JWT).
 *
 * Implementa la emisión y validación de tokens de autenticación sin estado (stateless),
 * traduciendo inconsistencias o expiraciones a instancias estandarizadas de AppError con código HTTP 401.
 *
 * @module utils/token
 */

import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import AppError from './AppError.js';

// Cargar variables de entorno desde el archivo .env
dotenv.config();

// Validación estricta en producción: no arrancar si la clave secreta no está configurada
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET debe estar definido obligatoriamente en el entorno de producción.');
}

/**
 * Clave secreta utilizada para la firma simétrica de tokens JWT.
 * @constant {string}
 */
export const JWT_SECRET = process.env.JWT_SECRET || 'eventos-mariscalinos-secret-fallback-key';

/**
 * Tiempo de expiración por defecto para los tokens JWT emitidos.
 * @constant {string}
 */
export const TOKEN_EXPIRATION = process.env.JWT_EXPIRES_IN || '24h';

/**
 * Genera un JSON Web Token firmado que encapsula los datos del usuario.
 *
 * El payload debe contener obligatoriamente el identificador del usuario (`id` o `userId`)
 * y su correo electrónico (`email`).
 *
 * @function generateToken
 * @param {Object} payload - Objeto con los datos a incluir en las reclamaciones (claims) del token.
 * @param {Object} [options={}] - Opciones adicionales para jwt.sign (ej. sobrescribir expiresIn para pruebas).
 * @returns {string} Token JWT firmado en formato compacto.
 * @throws {AppError} Si el payload no es válido o carece de los campos obligatorios.
 */
export function generateToken(payload, options = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError('El payload debe ser un objeto válido.', 400);
  }

  const userId = payload.userId ?? payload.id;
  if (userId === undefined || userId === null || !payload.email || typeof payload.email !== 'string') {
    throw new AppError('El payload debe contener al menos un identificador (id o userId) y correo electrónico (email).', 400);
  }

  const signOptions = {
    expiresIn: TOKEN_EXPIRATION,
    ...options
  };

  return jwt.sign(payload, JWT_SECRET, signOptions);
}

/**
 * Verifica la firma y vigencia de un JSON Web Token y decodifica su contenido.
 *
 * En caso de expiración o firma corrupta/inválida, captura la excepción y lanza
 * una instancia de AppError con código HTTP 401 (Unauthorized).
 *
 * @function verifyToken
 * @param {string} token - Cadena JWT compacta a verificar.
 * @returns {Object} Objeto decodificado (decoded) con el payload del usuario.
 * @throws {AppError} Con código HTTP 401 si el token expiró, es inválido o no fue provisto.
 */
export function verifyToken(token) {
  if (!token || typeof token !== 'string') {
    throw new AppError('Token de autenticación no proporcionado o inválido.', 401);
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new AppError('El token de autenticación ha expirado.', 401);
    }
    if (error.name === 'JsonWebTokenError') {
      throw new AppError('Token de autenticación inválido o corrupto.', 401);
    }
    throw new AppError(error.message || 'Error en la verificación del token de autenticación.', 401);
  }
}

export default {
  JWT_SECRET,
  TOKEN_EXPIRATION,
  generateToken,
  verifyToken
};
