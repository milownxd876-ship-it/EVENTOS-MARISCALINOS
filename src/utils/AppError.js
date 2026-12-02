/**
 * Clase personalizada para el manejo homogéneo de errores operacionales en la aplicación.
 *
 * Extiende la clase nativa Error para incorporar códigos de estado HTTP y distinguir
 * errores operacionales predecibles de errores no controlados del sistema.
 *
 * @class AppError
 * @extends Error
 */
export class AppError extends Error {
  /**
   * Crea una nueva instancia de AppError.
   *
   * @param {string} message - Mensaje descriptivo del error destinado al cliente o log.
   * @param {number} [statusCode=500] - Código de estado HTTP correspondiente.
   */
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export default AppError;
