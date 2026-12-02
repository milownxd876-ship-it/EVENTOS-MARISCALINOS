/**
 * Enrutador de Usuarios para la API REST.
 *
 * Mapea exclusivamente los endpoints protegidos para la consulta y actualización
 * de perfiles personales, búsqueda en el directorio y gestión de relaciones de amistad
 * hacia sus respectivos controladores, respetando el Principio de Responsabilidad Única (SRP).
 *
 * Prefijo canónico al montarse en la aplicación: /api/v1/users
 *
 * @module routes/userRoutes
 */

import { Router } from 'express';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import {
  getMyProfile,
  updateMyProfile,
  getUserProfileById,
  searchUsers,
  connectFriend,
} from '../controllers/userController.js';

/**
 * Instancia del enrutador de Express para usuarios.
 */
const router = Router();

/**
 * Aplicación global del middleware de autenticación (RN-02).
 * Todas las rutas de este enrutador requieren un token JWT válido.
 */
router.use(authenticateToken);

/* ==========================================================================
   RUTAS ESTÁTICAS (Definidas primero para evitar colisiones con parámetros :id)
   ========================================================================== */

/**
 * @route /me
 * @desc Obtiene o actualiza el perfil completo del usuario autenticado (RN-03)
 * @access Privado (Requiere Token)
 */
router.route('/me')
  .get(getMyProfile)
  .put(updateMyProfile)
  .patch(updateMyProfile);

/**
 * @route GET /search
 * @desc Búsqueda de usuarios en el directorio escolar por parámetro ?q=
 * @access Privado (Requiere Token)
 */
router.get('/search', searchUsers);

/* ==========================================================================
   RUTAS DINÁMICAS PARAMETRIZADAS (/:id)
   ========================================================================== */

/**
 * @route GET /:id
 * @desc Consulta el perfil público sanitizado de un usuario (email omitido si no es propio)
 * @access Privado (Requiere Token)
 */
router.get('/:id', getUserProfileById);

/**
 * @route POST /:id/friends
 * @desc Vincula al usuario especificado como amigo
 * @access Privado (Requiere Token)
 */
router.post('/:id/friends', connectFriend);

/**
 * @route POST /friends/:id
 * @desc Alias REST para vinculación de amigos
 * @access Privado (Requiere Token)
 */
router.post('/friends/:id', connectFriend);

export { router as userRoutes, router };
export default router;
