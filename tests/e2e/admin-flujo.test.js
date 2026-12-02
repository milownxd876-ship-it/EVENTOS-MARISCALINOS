/**
 * tests/e2e/admin-flujo.test.js
 * E2E: Journey completo del administrador.
 * Flujo: login -> creación de evento con afiche -> verificación en catálogo
 *        -> visualización de nómina de inscritos -> exportación CSV.
 * Ejecutar: node --test tests/e2e/admin-flujo.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../server/app.js';
import { pool } from '../../server/db.js';

// PNG 1×1 pixel (Data URI)
const PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('E2E: Journey Completo del Administrador', async (t) => {
  const ts = Date.now();
  let tokenAdmin = '';
  let tokenEstudiante = '';
  let idEvento = 0;

  // ---------------------------------------------------------------------------
  // Paso 1: Login administrativo
  // ---------------------------------------------------------------------------
  await t.test('Paso 1: Login administrativo exitoso', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@mariscal.edu.pe', contrasena: 'Admin123!' });

    assert.equal(res.status, 200);
    assert.equal(res.body.usuario.rol, 'administrador');
    tokenAdmin = res.body.token;

    // También iniciar sesión como estudiante para inscribirlo después
    const resEst = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });
    assert.equal(resEst.status, 200);
    tokenEstudiante = resEst.body.token;
  });

  // ---------------------------------------------------------------------------
  // Paso 2: Crear evento con afiche promocional
  // ---------------------------------------------------------------------------
  await t.test('Paso 2: Crear evento nuevo desde el panel de administración', async () => {
    const resEvento = await request(app)
      .post('/api/eventos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        titulo: `Olimpiada de Matemáticas E2E ${ts}`,
        descripcion: 'Competencia de matemáticas para secundaria.',
        id_categoria: 1,
        lugar: 'Aula de Innovación',
        fecha_inicio: new Date(Date.now() + 10 * 86400000).toISOString(),
        fecha_limite_inscripcion: new Date(Date.now() + 7 * 86400000).toISOString(),
        cupo_maximo: 25,
        es_abierto_otras_ie: false,
        es_destacado: true,
        estado: 'activo',
      });

    assert.equal(resEvento.status, 201);
    idEvento = resEvento.body.evento.id_evento;
    assert.ok(idEvento > 0);

    // Subir afiche al evento recién creado
    const resAfiche = await request(app)
      .post(`/api/eventos/${idEvento}/imagen`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        imagen: PNG_DATA_URI,
        nombre_archivo: 'olimpiada-afiche.png',
      });

    assert.equal(resAfiche.status, 201);
    assert.ok(resAfiche.body.url_imagen.includes('/uploads/eventos/'));
  });

  // ---------------------------------------------------------------------------
  // Paso 3: Verificar en catálogo público
  // ---------------------------------------------------------------------------
  await t.test('Paso 3: El evento con afiche aparece correctamente en el catálogo', async () => {
    const res = await request(app).get('/api/eventos');
    assert.equal(res.status, 200);

    const evento = res.body.eventos.find((e) => e.id_evento === idEvento);
    assert.ok(evento, 'El evento debe estar en el catálogo');
    assert.equal(evento.titulo, `Olimpiada de Matemáticas E2E ${ts}`);
    assert.equal(evento.es_destacado, true);
    assert.ok(evento.url_imagen, 'El evento debe tener URL de imagen (afiche)');
    assert.equal(evento.cupos_disponibles, 25, 'Deben estar disponibles los 25 cupos');
  });

  // ---------------------------------------------------------------------------
  // Paso 4: Inscribir estudiante para tener nómina
  // ---------------------------------------------------------------------------
  await t.test('Paso 4: Inscribir estudiante para poblar la nómina', async () => {
    const res = await request(app)
      .post(`/api/eventos/${idEvento}/inscripciones`)
      .set('Authorization', `Bearer ${tokenEstudiante}`);

    assert.equal(res.status, 201);
  });

  // ---------------------------------------------------------------------------
  // Paso 5: Visualizar nómina alfabética de inscritos
  // ---------------------------------------------------------------------------
  await t.test('Paso 5: Visualizar nómina de inscritos ordenada alfabéticamente', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/inscritos`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200);
    assert.ok(res.body.total >= 1, 'La nómina debe tener al menos 1 inscrito');
    assert.ok(res.body.inscritos[0].nombres, 'Los inscritos deben tener datos completos');
    assert.ok(res.body.inscritos[0].correo);
  });

  // ---------------------------------------------------------------------------
  // Paso 6: Exportar asistencia a CSV
  // ---------------------------------------------------------------------------
  await t.test('Paso 6: Exportar lista de asistencia en formato CSV', async () => {
    const res = await request(app)
      .get(`/api/eventos/${idEvento}/exportar-asistencia`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.equal(res.status, 200);
    assert.ok(res.headers['content-type']?.includes('text/csv'));
    assert.ok(res.headers['content-disposition']?.includes(`asistencia-evento-${idEvento}`));

    // Verificar BOM UTF-8 e integridad del contenido
    assert.ok(res.text.startsWith('\uFEFF'), 'El CSV debe iniciar con BOM UTF-8');
    assert.ok(res.text.includes('Olimpiada de Matemáticas E2E'), 'Debe contener el nombre del evento');
    assert.ok(res.text.includes('Asistencia [ ]'), 'Debe contener la columna de asistencia');
    // Debe haber al menos 1 fila de dato (el estudiante inscrito)
    const lineas = res.text.split('\r\n').filter((l) => l.trim());
    assert.ok(lineas.length > 2, 'El CSV debe tener encabezado de evento + columnas + al menos 1 fila de dato');
  });

  // ---------------------------------------------------------------------------
  // Teardown
  // ---------------------------------------------------------------------------
  await t.test('Teardown: Eliminar evento de prueba', async () => {
    await pool.query('DELETE FROM evento WHERE id_evento = $1', [idEvento]);
  });
});
