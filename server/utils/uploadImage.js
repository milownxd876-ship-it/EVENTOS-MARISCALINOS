import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const UPLOADS_DIR = join(root, 'public', 'uploads', 'eventos');

// Asegurar que el directorio de uploads exista
if (!existsSync(UPLOADS_DIR)) {
  mkdirSync(UPLOADS_DIR, { recursive: true });
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const EXTENSIONES_PERMITIDAS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MIMES_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function guardarAficheEvento(idEvento, dataUriOrBase64, nombreOriginal = 'afiche.png') {
  if (!dataUriOrBase64) {
    throw Object.assign(new Error('No se proporcionó ningún archivo de imagen'), { status: 400 });
  }

  let mimeType = '';
  let base64Clean = dataUriOrBase64;

  if (dataUriOrBase64.startsWith('data:')) {
    const match = dataUriOrBase64.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      throw Object.assign(new Error('Formato de datos de imagen inválido'), { status: 400 });
    }
    mimeType = match[1].toLowerCase();
    base64Clean = match[2];
  }

  const ext = (extname(nombreOriginal) || (mimeType === 'image/jpeg' ? '.jpg' : mimeType === 'image/webp' ? '.webp' : '.png')).toLowerCase();

  if (!EXTENSIONES_PERMITIDAS.has(ext) || (mimeType && !MIMES_PERMITIDOS.has(mimeType))) {
    throw Object.assign(new Error('Formato no permitido. Solo se aceptan imágenes JPG, PNG o WebP'), { status: 400 });
  }

  const buffer = Buffer.from(base64Clean, 'base64');
  if (buffer.length > MAX_SIZE_BYTES) {
    throw Object.assign(new Error('La imagen excede el tamaño máximo permitido de 5 MB'), { status: 400 });
  }

  const nombreArchivo = `afiche-${idEvento}-${Date.now()}${ext}`;
  const rutaDestino = join(UPLOADS_DIR, nombreArchivo);

  writeFileSync(rutaDestino, buffer);

  const formatoVal = ext === '.png' ? 'PNG' : (ext === '.jpg' || ext === '.jpeg') ? 'JPG' : null;
  const tamanoMb = Math.max(0.01, Math.round((buffer.length / (1024 * 1024)) * 100) / 100);

  return {
    url: `/uploads/eventos/${nombreArchivo}`,
    formato: formatoVal,
    tamanoMb,
  };
}
