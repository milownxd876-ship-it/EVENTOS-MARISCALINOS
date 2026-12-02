import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { signToken, authRequired } from '../auth.js';

const router = Router();
const DOMINIO_COLEGIO = 'mariscal.edu.pe';

function toPublicUser(row) {
  return {
    id_usuario: row.id_usuario,
    nombres: row.nombres,
    apellidos: row.apellidos,
    correo: row.correo,
    grado_seccion: row.grado_seccion,
    rol: row.rol,
  };
}

router.post('/register', async (req, res) => {
  const {
    nombres,
    apellidos,
    correo,
    contrasena,
    grado_seccion,
    acepta_privacidad,
    id_evento,
    institucion,
  } = req.body ?? {};

  if (!nombres?.trim() || !apellidos?.trim() || !correo?.trim() || !contrasena) {
    return res.status(400).json({ error: 'Nombres, apellidos, correo y contraseña son obligatorios' });
  }
  if (String(contrasena).length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }
  if (!acepta_privacidad) {
    return res.status(400).json({ error: 'Debes aceptar las políticas de privacidad y uso escolar' });
  }

  const email = String(correo).trim().toLowerCase();
  const esInstitucional = email.endsWith(`@${DOMINIO_COLEGIO}`);
  let idIe;

  if (esInstitucional) {
    const { rows } = await pool.query(
      'SELECT id_ie FROM institucion_educativa WHERE dominio_correo = $1',
      [DOMINIO_COLEGIO],
    );
    if (!rows.length) {
      return res.status(500).json({ error: 'La institución del colegio no está configurada' });
    }
    idIe = rows[0].id_ie;
  } else {
    if (!id_evento) {
      return res.status(400).json({
        error: 'Debes seleccionar un evento escolar abierto para registrarte como estudiante de otra institución',
      });
    }
    const { rows: eventos } = await pool.query(
      'SELECT es_abierto_otras_ie FROM evento WHERE id_evento = $1',
      [id_evento],
    );
    if (!eventos.length) {
      return res.status(404).json({ error: 'El evento indicado no existe' });
    }
    if (!eventos[0].es_abierto_otras_ie) {
      return res.status(403).json({ error: 'El evento no está abierto a otras instituciones' });
    }
    const dominio = email.split('@')[1] ?? 'externa.edu';
    const nombreIe = institucion?.trim() || `Institución ${dominio}`;
    const { rows } = await pool.query(
      `INSERT INTO institucion_educativa (nombre, dominio_correo)
       VALUES ($1, $2)
       ON CONFLICT (dominio_correo) DO UPDATE SET nombre = EXCLUDED.nombre
       RETURNING id_ie`,
      [nombreIe, dominio],
    );
    idIe = rows[0].id_ie;
  }

  const { rows: roles } = await pool.query("SELECT id_rol FROM rol WHERE nombre = 'estudiante'");
  if (!roles.length) {
    return res.status(500).json({ error: 'El rol estudiante no está configurado' });
  }

  const hash = await bcrypt.hash(String(contrasena), 10);

  try {
    const { rows } = await pool.query(
      `INSERT INTO usuario
         (id_ie, id_rol, nombres, apellidos, correo, contrasena_hash, grado_seccion, acepta_privacidad)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id_usuario, nombres, apellidos, correo, grado_seccion`,
      [
        idIe,
        roles[0].id_rol,
        nombres.trim(),
        apellidos.trim(),
        email,
        hash,
        grado_seccion?.trim() || null,
        Boolean(acepta_privacidad),
      ],
    );
    const usuario = { ...rows[0], rol: 'estudiante' };
    return res.status(201).json({ usuario, token: signToken(usuario) });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'El correo electrónico ya se encuentra registrado' });
    }
    throw err;
  }
});

router.post('/login', async (req, res) => {
  const { correo, contrasena } = req.body ?? {};
  if (!correo?.trim() || !contrasena) {
    return res.status(400).json({ error: 'Correo y contraseña son obligatorios' });
  }

  const email = String(correo).trim().toLowerCase();
  const { rows } = await pool.query(
    `SELECT u.id_usuario, u.nombres, u.apellidos, u.correo, u.contrasena_hash,
            u.grado_seccion, r.nombre AS rol
       FROM usuario u
       JOIN rol r ON r.id_rol = u.id_rol
      WHERE u.correo = $1`,
    [email],
  );

  if (!rows.length) {
    return res.status(401).json({ error: 'Credenciales inválidas: correo no registrado o contraseña incorrecta' });
  }

  const coincide = await bcrypt.compare(String(contrasena), rows[0].contrasena_hash);
  if (!coincide) {
    return res.status(401).json({ error: 'Credenciales inválidas: correo no registrado o contraseña incorrecta' });
  }

  const usuario = toPublicUser(rows[0]);
  return res.json({ usuario, token: signToken(usuario) });
});

router.get('/me', authRequired, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT u.id_usuario, u.nombres, u.apellidos, u.correo, u.grado_seccion, r.nombre AS rol
       FROM usuario u
       JOIN rol r ON r.id_rol = u.id_rol
      WHERE u.id_usuario = $1`,
    [req.user.id_usuario],
  );
  if (!rows.length) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }
  return res.json({ usuario: toPublicUser(rows[0]) });
});

export default router;
