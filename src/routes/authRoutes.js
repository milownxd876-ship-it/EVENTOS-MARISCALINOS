/**
 * Enrutador de Autenticación para la API REST.
 *
 * Mapea exclusivamente los endpoints públicos de registro e inicio de sesión hacia sus
 * respectivos métodos en authController, respetando estrictamente el Principio de
 * Responsabilidad Única (SRP).
 *
 * Prefijo canónico al montarse en la aplicación: /api/v1/auth
 *
 * @module routes/authRoutes
 */

import { Router } from 'express';
import { register, login } from '../controllers/authController.js';

/**
 * Instancia del enrutador de Express para autenticación.
 */
const router = Router();

/**
 * @route POST /register
 * @desc Registro de nuevo usuario (RF-01, RN-01, RNF-01)
 * @access Público
 */
router.post('/register', register);

/**
 * @route POST /login
 * @desc Inicio de sesión y emisión de token JWT (RF-02)
 * @access Público
 */
router.post('/login', login);

export { router as authRoutes, router };
export default router;
