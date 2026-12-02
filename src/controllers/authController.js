/**
 * Controlador de Autenticación para el procesamiento de solicitudes HTTP de registro e inicio de sesión.
 *
 * Implementa el principio de responsabilidad única (SRP), orquestando validaciones de entrada,
 * reglas de negocio de unicidad (RN-01), hashing seguro de contraseñas (RNF-01),
 * emisión de tokens de sesión JWT (RF-02) y formateo de respuestas JSON unificadas.
 *
 * @module controllers/authController
 */

import { findUserByEmail, createUser } from '../models/userModel.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { generateToken } from '../utils/token.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Expresión regular estándar para validación sintáctica de formato de correo electrónico.
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Procesa el registro de un nuevo usuario en la plataforma (RF-01, RN-01, RNF-01).
 *
 * 1. Extrae fullName, email y password de req.body.
 * 2. Valida presencia de datos, formato de correo y contraseña >= 8 caracteres (AppError 400).
 * 3. Valida unicidad de correo consultando la base de datos (RN-01 -> AppError 409).
 * 4. Hashea la contraseña con bcrypt (RNF-01).
 * 5. Persiste el registro y responde con HTTP 201 Created excluyendo el hash sensible.
 *
 * @function register
 * @route POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body || {};

  // Validaciones de presencia y formato
  if (!fullName || typeof fullName !== 'string' || fullName.trim().length === 0) {
    throw new AppError('El nombre completo es obligatorio.', 400);
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError('Debe proporcionar un correo electrónico con formato válido.', 400);
  }

  if (!password || typeof password !== 'string' || password.length < 8) {
    throw new AppError('La contraseña debe tener una longitud mínima de 8 caracteres.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = fullName.trim();

  // Regla de Negocio RN-01: Unicidad de Cuenta
  const existingUser = await findUserByEmail(normalizedEmail);
  if (existingUser) {
    throw new AppError('El correo electrónico ya se encuentra registrado.', 409);
  }

  // Cifrado de Credenciales RNF-01
  const passwordHash = await hashPassword(password);

  // Persistencia en SQLite
  const newUser = await createUser({
    fullName: trimmedName,
    email: normalizedEmail,
    passwordHash,
  });

  // Datos públicos del usuario creado (omitiendo explícitamente password_hash)
  const userData = {
    id: newUser.id,
    fullName: newUser.fullName || newUser.full_name,
    email: newUser.email,
    created_at: newUser.created_at,
  };

  return sendSuccess(res, 201, { user: userData });
});

/**
 * Procesa el inicio de sesión de un usuario y emite un token de sesión JWT (RF-02).
 *
 * 1. Extrae email y password de req.body.
 * 2. Valida presencia de credenciales (AppError 400).
 * 3. Busca el usuario y verifica la contraseña con comparePassword.
 *    Si falla, responde con AppError 401 genérico ("Credenciales inválidas").
 * 4. Genera el token JWT con generateToken({ userId: user.id, email: user.email }).
 * 5. Responde con HTTP 200 OK y la estructura estándar con token y datos públicos.
 *
 * @function login
 * @route POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  // Validación de presencia
  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Debe proporcionar correo electrónico y contraseña.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Búsqueda del usuario por correo
  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    throw new AppError('Credenciales inválidas.', 401);
  }

  // Verificación criptográfica de contraseña
  const isMatch = await comparePassword(password, user.password_hash);
  if (!isMatch) {
    throw new AppError('Credenciales inválidas.', 401);
  }

  // Generación de Sesión JWT
  const token = generateToken({
    userId: user.id,
    email: user.email,
  });

  // Datos públicos del usuario (omitiendo password_hash)
  const userData = {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    created_at: user.created_at,
  };

  return sendSuccess(res, 200, {
    token,
    user: userData,
  });
});

export default {
  register,
  login,
};
