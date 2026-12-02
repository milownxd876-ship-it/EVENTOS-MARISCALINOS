import express from 'express';
import cors from 'cors';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkHealth } from './db.js';
import authRoutes from './routes/auth.js';
import eventoRoutes from './routes/eventos.js';
import categoriaRoutes from './routes/categorias.js';
import inscripcionRoutes from './routes/inscripciones.js';

const app = express();
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : [];
app.use(cors({
  origin: (origin, cb) => {
    // permitir peticiones sin origin (ej. mobile, curl) y orígenes en lista blanca
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return cb(null, true);
    }
    cb(new Error(`CORS bloqueado: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// __dirname de este archivo es <proyecto>/server/
// uploadImage.js guarda en <proyecto>/server/public/uploads/eventos/
// así que servimos desde ese mismo directorio
const serverDir = dirname(fileURLToPath(import.meta.url));
const publicUploads = join(serverDir, 'public', 'uploads');
// Crear el árbol completo de uploads al arrancar (incluye el subdirectorio eventos/)
mkdirSync(join(publicUploads, 'eventos'), { recursive: true });
app.use('/uploads', express.static(publicUploads));

const root = dirname(serverDir); // raíz del proyecto (para dist/)

app.get('/api/health', async (req, res) => {
  try {
    const ok = await checkHealth();
    res.json({ ok });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/eventos', eventoRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api', inscripcionRoutes);

const dist = join(root, 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(join(dist, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

export default app;
