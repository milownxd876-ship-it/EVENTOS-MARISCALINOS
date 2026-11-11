import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

router.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT id_categoria, nombre, descripcion FROM categoria ORDER BY nombre');
  res.json({ categorias: rows });
});

export default router;
