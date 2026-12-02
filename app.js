/**
 * Archivo principal de arranque del servidor y ensamblaje de la aplicación.
 *
 * Inicializa la base de datos relacional SQLite3, configura middlewares globales
 * de seguridad y parseo, monta las rutas REST versionadas (/api/v1/...), despacha
 * archivos estáticos del frontend (public/) y centraliza el manejo de errores.
 *
 * @module app
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { initializeDatabase } from './src/config/initDb.js';
import authRoutes from './src/routes/authRoutes.js';
import userRoutes from './src/routes/userRoutes.js';
import postRoutes from './src/routes/postRoutes.js';
import { AppError } from './src/utils/AppError.js';
import { errorMiddleware } from './src/middlewares/errorMiddleware.js';

// 1. Inicialización de la base de datos SQLite3 e integridad referencial
initializeDatabase();

// 2. Instanciación de la aplicación Express
const app = express();

// Resolución de ruta para archivos estáticos en entorno ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 3. Middlewares base de seguridad y parseo de peticiones
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// 4. Servidor de archivos estáticos para la interfaz web (Frontend Vanilla)
app.use(express.static(path.join(__dirname, 'public')));

// 5. Montaje de Enrutadores de la API REST versionada (/api/v1/...)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/posts', postRoutes);

// 6. Manejo de Rutas No Encontradas (404) para la API
app.use('/api', (req, res, next) => {
  next(new AppError('Ruta no encontrada', 404));
});

// 7. Middleware Global de Manejo de Errores (debe ser el último en la cadena)
app.use(errorMiddleware);

// 8. Configuración y escucha del servidor HTTP
const PORT = process.env.PORT || 3000;

let server;
const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectRun || process.env.NODE_ENV === 'production') {
  server = app.listen(PORT, () => {
    const entornoActivo = process.env.NODE_ENV || 'development';
    console.log(`[Servidor Escolar] Entorno activo: ${entornoActivo}`);
    console.log(`[Servidor Escolar] Servidor escuchando en: http://localhost:${PORT}`);
  });
}

export { app, server };
export default app;
