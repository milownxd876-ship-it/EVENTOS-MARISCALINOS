/**
 * Envuelve una función controladora asíncrona de Express para delegar cualquier
 * excepción o rechazo de promesa al middleware global de manejo de errores (next).
 *
 * Retorna la promesa para facilitar la espera asíncrona en suites de pruebas unitarias.
 *
 * @function asyncHandler
 * @param {Function} fn - Función controladora asíncrona (req, res, next).
 * @returns {Function} Middleware de Express que captura excepciones automáticamente.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  return Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
