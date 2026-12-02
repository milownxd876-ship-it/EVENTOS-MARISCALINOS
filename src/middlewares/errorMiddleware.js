/**
 * Middleware global de manejo de excepciones y errores para Express.
 *
 * Intercepta cualquier error propagado en la cadena de middlewares, extrayendo
 * el código de estado HTTP correspondiente (4xx o 5xx) y retornando una
 * respuesta unificada en formato JSON estándar:
 * {
 *   "status": "error",
 *   "message": "..."
 * }
 *
 * @module middlewares/errorMiddleware
 */

import { AppError } from '../utils/AppError.js';

/**
 * Middleware centralizado para captura y formateo de errores en la API REST.
 *
 * @function errorMiddleware
 * @param {Error|AppError} err - Error capturado en la aplicación.
 * @param {import('express').Request} req - Objeto de solicitud de Express.
 * @param {import('express').Response} res - Objeto de respuesta de Express.
 * @param {import('express').NextFunction} next - Función de continuación.
 * @returns {import('express').Response} Respuesta JSON estandarizada con código de error.
 */
export const errorMiddleware = (err, req, res, next) => {
  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const message = err.message || 'Error interno del servidor.';

  // Registro de errores críticos en entornos fuera de pruebas
  if (process.env.NODE_ENV !== 'test' && (!err.isOperational || statusCode === 500)) {
    console.error('[Error no controlado]:', err);
  }

  return res.status(statusCode).json({
    status: 'error',
    message,
  });
};

export { errorMiddleware as default };
