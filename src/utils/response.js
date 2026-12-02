/**
 * Utilidades para estructuración homogénea de respuestas HTTP en la API.
 *
 * @module utils/response
 */

/**
 * Envía una respuesta HTTP estandarizada con formato JSON unificado:
 * {
 *   "status": "success",
 *   "data": { ... }
 * }
 *
 * @function sendSuccess
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @param {number} [statusCode=200] - Código de estado HTTP.
 * @param {Object} [data={}] - Objeto o arreglo de datos a retornar al cliente.
 * @returns {Object} Respuesta JSON formateada.
 */
export const sendSuccess = (res, statusCode = 200, data = {}) => {
  return res.status(statusCode).json({
    status: 'success',
    data,
  });
};

export default {
  sendSuccess,
};
