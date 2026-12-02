import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guardarAficheEvento, UPLOADS_DIR } from '../../server/utils/uploadImage.js';

test('Unitaria: Procesamiento y Validación de Afiches (server/utils/uploadImage.js)', async (t) => {
  const archivosCreados = [];

  const pngBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const jpgBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
  const webpBase64 = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';

  await t.test('Guarda afiche PNG válido y calcula tamaño y formato', () => {
    const resultado = guardarAficheEvento(991, pngBase64, 'afiche.png');
    assert.ok(resultado.url.startsWith('/uploads/eventos/afiche-991-'));
    assert.equal(resultado.formato, 'PNG');
    assert.ok(resultado.tamanoMb > 0);

    const rutaFisica = join(UPLOADS_DIR, resultado.url.replace('/uploads/eventos/', ''));
    assert.ok(existsSync(rutaFisica));
    archivosCreados.push(rutaFisica);
  });

  await t.test('Guarda afiche JPG válido y reconoce formato JPG', () => {
    const resultado = guardarAficheEvento(992, jpgBase64, 'foto.jpg');
    assert.ok(resultado.url.endsWith('.jpg'));
    assert.equal(resultado.formato, 'JPG');
    assert.ok(resultado.tamanoMb > 0);

    const rutaFisica = join(UPLOADS_DIR, resultado.url.replace('/uploads/eventos/', ''));
    assert.ok(existsSync(rutaFisica));
    archivosCreados.push(rutaFisica);
  });

  await t.test('Guarda afiche WebP válido', () => {
    const resultado = guardarAficheEvento(993, webpBase64, 'banner.webp');
    assert.ok(resultado.url.endsWith('.webp'));
    assert.ok(resultado.tamanoMb > 0);

    const rutaFisica = join(UPLOADS_DIR, resultado.url.replace('/uploads/eventos/', ''));
    assert.ok(existsSync(rutaFisica));
    archivosCreados.push(rutaFisica);
  });

  await t.test('Lanza error 400 si no se envían datos', () => {
    assert.throws(
      () => guardarAficheEvento(994, null),
      (err) => err.status === 400 && err.message.includes('No se proporcionó ningún archivo')
    );
  });

  await t.test('Lanza error 400 para formatos no permitidos (.pdf, .txt)', () => {
    const fakePdf = 'data:application/pdf;base64,JVBERi0xLjUKJYCBgoMK';
    assert.throws(
      () => guardarAficheEvento(995, fakePdf, 'documento.pdf'),
      (err) => err.status === 400 && err.message.includes('Formato no permitido')
    );
  });

  await t.test('Lanza error 400 si el archivo supera el límite de 5 MB', () => {
    const bufferGrande = Buffer.alloc(5.1 * 1024 * 1024, 0);
    const base64Pesado = `data:image/jpeg;base64,${bufferGrande.toString('base64')}`;
    assert.throws(
      () => guardarAficheEvento(996, base64Pesado, 'pesado.jpg'),
      (err) => err.status === 400 && err.message.includes('excede el tamaño máximo permitido de 5 MB')
    );
  });

  await t.test('Limpieza de archivos generados durante la prueba unitaria', () => {
    for (const ruta of archivosCreados) {
      if (existsSync(ruta)) {
        unlinkSync(ruta);
      }
    }
  });
});

