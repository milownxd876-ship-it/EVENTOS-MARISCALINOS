import jwt from 'jsonwebtoken';
import 'dotenv/config';

const SECRET = process.env.JWT_SECRET || 'dev_jwt_secret_mariscalinos_2026';
const EXPIRES = process.env.JWT_EXPIRES_IN ?? '8h';

export function signToken(usuario) {
  return jwt.sign(
    { id_usuario: usuario.id_usuario, rol: usuario.rol, correo: usuario.correo },
    SECRET,
    { expiresIn: EXPIRES },
  );
}

export function authRequired(req, res, next) {
  const header = req.headers.authorization ?? '';
  const [type, token] = header.split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Sesión inválida o expirada' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para esta acción' });
    }
    next();
  };
}
