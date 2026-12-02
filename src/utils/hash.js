/**
 * Módulo de utilidades criptográficas para gestión y hashing seguro de contraseñas.
 *
 * Implementa las directivas de seguridad para almacenamiento y verificación de
 * credenciales de usuario mediante el algoritmo bcrypt, garantizando el
 * cumplimiento explícito del RNF-01 (saltRounds >= 10) y la estrategia del SAD.
 *
 * @module utils/hash
 */

import bcrypt from 'bcryptjs';

/**
 * Factor de costo (rondas de sal) para el algoritmo bcrypt.
 * Definido como constante global en UPPER_SNAKE_CASE garantizando
 * el cumplimiento de RNF-01 (saltRounds >= 10).
 * @constant {number}
 */
export const SALT_ROUNDS = 10;

/**
 * Genera un hash criptográfico seguro a partir de una contraseña en texto plano.
 *
 * Ejecución asíncrona que delega el cómputo intensivo a los hilos de libuv,
 * evitando bloquear el Event Loop principal de Node.js.
 *
 * @async
 * @function hashPassword
 * @param {string} plainPassword - Contraseña en texto plano a procesar.
 * @returns {Promise<string>} Hash seguro generado con sal incorporada.
 * @throws {Error} Si la contraseña no es una cadena de texto válida o está vacía.
 */
export async function hashPassword(plainPassword) {
  if (typeof plainPassword !== 'string' || plainPassword.trim().length === 0) {
    throw new Error('La contraseña debe ser una cadena de texto no vacía.');
  }

  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
}

/**
 * Compara una contraseña en texto plano contra un hash almacenado.
 *
 * Utiliza comparación segura para mitigar ataques de temporización (timing attacks).
 * Si cualquiera de los parámetros no está presente o no es válido, retorna false.
 *
 * @async
 * @function comparePassword
 * @param {string} plainPassword - Contraseña en texto plano provista durante el inicio de sesión.
 * @param {string} hashedPassword - Hash de contraseña recuperado de la base de datos.
 * @returns {Promise<boolean>} true si coincide la contraseña con el hash; false si no coincide o si falta algún parámetro.
 */
export async function comparePassword(plainPassword, hashedPassword) {
  if (
    !plainPassword ||
    !hashedPassword ||
    typeof plainPassword !== 'string' ||
    typeof hashedPassword !== 'string'
  ) {
    return false;
  }

  try {
    return await bcrypt.compare(plainPassword, hashedPassword);
  } catch {
    return false;
  }
}

export default {
  SALT_ROUNDS,
  hashPassword,
  comparePassword,
};
