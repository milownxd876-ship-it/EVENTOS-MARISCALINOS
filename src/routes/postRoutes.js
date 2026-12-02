/**
 * Enrutador de Publicaciones para la API REST escolar.
 *
 * Mapea exclusivamente los endpoints protegidos para la creación de estados,
 * consulta del feed con filtrado por privacidad y eliminación segura bajo
 * control de propiedad hacia sus respectivos controladores, respetando
 * estrictamente el Principio de Responsabilidad Única (SRP).
 *
 * Prefijo canónico al montarse en la aplicación: /api/v1/posts
 *
 * @module routes/postRoutes
 */

import { Router } from 'express';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import {
  createNewPost,
  getFeed,
  removePost,
} from '../controllers/postController.js';

/**
 * Instancia del enrutador de Express para publicaciones.
 */
const router = Router();

/**
 * Aplicación global del middleware de autenticación (RN-02).
 * Todas las rutas de este enrutador requieren un token JWT Bearer válido.
 */
router.use(authenticateToken);

/* ==========================================================================
   RUTAS RAÍZ (Agrupadas mediante router.route('/'))
   ========================================================================== */

/**
 * @route /
 * @desc Gestión del feed y creación de nuevas publicaciones
 * - GET /: Obtiene el feed de publicaciones visibles para el usuario autenticado (RF-04)
 * - POST /: Crea una nueva publicación con nivel de visibilidad (PUBLIC, FRIENDS, PRIVATE) (RF-03)
 * @access Privado (Requiere Token)
 */
router.route('/')
  .get(getFeed)
  .post(createNewPost);

/* ==========================================================================
   RUTAS PARAMETRIZADAS (/:id)
   ========================================================================== */

/**
 * @route DELETE /:id
 * @desc Elimina una publicación específica verificando propiedad (RN-03, RF-03)
 * @param {string} id - Identificador numérico entero positivo de la publicación
 * @access Privado (Requiere Token y ser el autor del recurso)
 */
router.delete('/:id', removePost);

export { router as postRoutes, router };
export default router;
