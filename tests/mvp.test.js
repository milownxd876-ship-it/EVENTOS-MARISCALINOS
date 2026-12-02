import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../server/app.js';
import { pool } from '../server/db.js';

test('MVP Eventos Mariscalinos - Suite de Pruebas de Integración', async (t) => {
  let adminToken = '';
  let studentToken = '';
  let studentId = 0;
  let eventoPruebaId = 0;
  let eventoAbiertoId = 0;
  let eventoVencidoId = 0;
  let inscripcionId = 0;
  let codigoConstancia = '';

  await t.test('1. Conectividad /api/health', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
  });

  await t.test('2. Autenticación y Control de Roles (RF-001, RF-010)', async (st) => {
    await st.test('2.1 Login institucional con estudiante semilla', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ correo: 'estudiante@mariscal.edu.pe', contrasena: 'Estudiante123!' });

      assert.equal(res.status, 200);
      assert.ok(res.body.token);
      assert.equal(res.body.usuario.rol, 'estudiante');
      studentToken = res.body.token;
      studentId = res.body.usuario.id_usuario;
    });

    await st.test('2.1 Login institucional con administrador semilla', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ correo: 'admin@mariscal.edu.pe', contrasena: 'Admin123!' });

      assert.equal(res.status, 200);
      assert.ok(res.body.token);
      assert.equal(res.body.usuario.rol, 'administrador');
      adminToken = res.body.token;
    });

    await st.test('2.3 Restricción de permisos: estudiante no puede crear eventos (403)', async () => {
      const res = await request(app)
        .post('/api/eventos')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          titulo: 'Intento de estudiante',
          descripcion: 'No permitido',
          id_categoria: 1,
          lugar: 'Patio',
          fecha_inicio: new Date(Date.now() + 86400000 * 5).toISOString(),
          fecha_limite_inscripcion: new Date(Date.now() + 86400000 * 3).toISOString(),
          cupo_maximo: 10,
        });

      assert.equal(res.status, 403);
    });
  });

  await t.test('3. Gestión Administrativa de Eventos (RF-002, RF-003, RF-004)', async (st) => {
    await st.test('3.2 Validación de fecha límite <= fecha inicio', async () => {
      const inicio = new Date(Date.now() + 86400000 * 2).toISOString();
      const limiteInvalido = new Date(Date.now() + 86400000 * 5).toISOString(); // posterior a inicio!

      const res = await request(app)
        .post('/api/eventos')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          titulo: 'Evento fecha inválida',
          descripcion: 'Descripción',
          id_categoria: 1,
          lugar: 'Auditorio',
          fecha_inicio: inicio,
          fecha_limite_inscripcion: limiteInvalido,
          cupo_maximo: 20,
        });

      assert.equal(res.status, 400);
      assert.match(res.body.error, /fecha límite.*igual o anterior/i);
    });

    await st.test('3.1 Creación de evento por administrador', async () => {
      const inicio = new Date(Date.now() + 86400000 * 10).toISOString();
      const limite = new Date(Date.now() + 86400000 * 8).toISOString();

      const res = await request(app)
        .post('/api/eventos')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          titulo: 'Torneo de Robótica MC',
          descripcion: 'Competencia interescolar de robots seguidores de línea.',
          id_categoria: 4, // Ciencia
          lugar: 'Laboratorio de Cómputo',
          fecha_inicio: inicio,
          fecha_limite_inscripcion: limite,
          cupo_maximo: 15,
          es_abierto_otras_ie: true,
          es_destacado: true,
          estado: 'activo',
        });

      assert.equal(res.status, 201);
      assert.ok(res.body.evento.id_evento);
      eventoPruebaId = res.body.evento.id_evento;
      eventoAbiertoId = eventoPruebaId;
    });

    await st.test('3.3 Edición de evento existente', async () => {
      const res = await request(app)
        .put(`/api/eventos/${eventoPruebaId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          titulo: 'Torneo de Robótica y Automatización MC',
          descripcion: 'Edición ampliada.',
          id_categoria: 4,
          lugar: 'Gimnasio techado',
          fecha_inicio: new Date(Date.now() + 86400000 * 10).toISOString(),
          fecha_limite_inscripcion: new Date(Date.now() + 86400000 * 8).toISOString(),
          cupo_maximo: 25,
          es_abierto_otras_ie: true,
          es_destacado: true,
          estado: 'activo',
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.evento.titulo, 'Torneo de Robótica y Automatización MC');
      assert.equal(res.body.evento.cupo_maximo, 25);
    });
  });

  await t.test('2.2 Registro de estudiante externo en evento abierto', async () => {
    const stamp = Date.now();
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        nombres: 'Estudiante',
        apellidos: 'Externo',
        correo: `externo_${stamp}@colegio-vecino.edu.pe`,
        contrasena: 'clave123',
        institucion: 'Colegio Vecino',
        id_evento: eventoAbiertoId,
        acepta_privacidad: true,
      });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.usuario.rol, 'estudiante');
  });

  await t.test('5. Control de Cupos, Cierre Automático e Inscripción (RF-003, RF-007, RF-011)', async (st) => {
    await st.test('5.3 Inscripción exitosa con usuario estudiante', async () => {
      const res = await request(app)
        .post(`/api/eventos/${eventoPruebaId}/inscripciones`)
        .set('Authorization', `Bearer ${studentToken}`);

      assert.equal(res.status, 201);
      assert.ok(res.body.constancia);
      assert.ok(res.body.constancia.codigo_verificacion);
      codigoConstancia = res.body.constancia.codigo_verificacion;

      // Obtener el id_inscripcion generado
      const misInsc = await request(app)
        .get('/api/mis-inscripciones')
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(misInsc.status, 200);
      assert.ok(misInsc.body.inscripciones.length > 0);
      const actual = misInsc.body.inscripciones.find((i) => i.id_evento === eventoPruebaId);
      assert.ok(actual);
      assert.equal(actual.estado, 'confirmada');
      inscripcionId = actual.id_inscripcion;
    });

    await st.test('Doble inscripción rechazada (409)', async () => {
      const res = await request(app)
        .post(`/api/eventos/${eventoPruebaId}/inscripciones`)
        .set('Authorization', `Bearer ${studentToken}`);

      assert.equal(res.status, 409);
    });

    await st.test('5.5 Bloqueo automático por fecha límite vencida', async () => {
      // Crear evento con fecha límite en el pasado
      const { rows } = await pool.query(
        `INSERT INTO evento
           (id_categoria, id_creador, id_ie, titulo, descripcion, lugar,
            fecha_inicio, fecha_limite_inscripcion, cupo_maximo, estado)
         VALUES (1, 1, 1, 'Evento Caducado', 'Desc', 'Lugar', now() + interval '2 days', now() - interval '1 hour', 10, 'activo')
         RETURNING id_evento`,
      );
      eventoVencidoId = rows[0].id_evento;

      const res = await request(app)
        .post(`/api/eventos/${eventoVencidoId}/inscripciones`)
        .set('Authorization', `Bearer ${studentToken}`);

      assert.equal(res.status, 409);
      assert.match(res.body.error, /Inscripción cerrada/i);
    });

    await st.test('5.6 Cancelación previa a la fecha límite libera cupo', async () => {
      const res = await request(app)
        .delete(`/api/inscripciones/${inscripcionId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      assert.equal(res.status, 200);

      // Verificar que el estado cambió a cancelada
      const misInsc = await request(app)
        .get('/api/mis-inscripciones')
        .set('Authorization', `Bearer ${studentToken}`);
      const cancelada = misInsc.body.inscripciones.find((i) => i.id_inscripcion === inscripcionId);
      assert.equal(cancelada.estado, 'cancelada');
    });
  });

  await t.test('6. Perfil, Constancias y Notificaciones (RF-005, RF-009, RF-013)', async (st) => {
    // Re-inscribirse para emitir nueva constancia válida
    const reInsc = await request(app)
      .post(`/api/eventos/${eventoPruebaId}/inscripciones`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(reInsc.status, 201);
    const nuevaConstancia = reInsc.body.constancia;
    const misInsc = await request(app)
      .get('/api/mis-inscripciones')
      .set('Authorization', `Bearer ${studentToken}`);
    const actual = misInsc.body.inscripciones.find((i) => i.id_evento === eventoPruebaId && i.estado === 'confirmada');

    await st.test('6.3 Consulta de constancia bajo demanda y verificación pública', async () => {
      const res = await request(app)
        .get(`/api/inscripciones/${actual.id_inscripcion}/constancia`)
        .set('Authorization', `Bearer ${studentToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.constancia.codigo_verificacion, nuevaConstancia.codigo_verificacion);

      // Verificación pública
      const verif = await request(app)
        .get(`/api/constancias/verificar/${nuevaConstancia.codigo_verificacion}`);
      assert.equal(verif.status, 200);
      assert.equal(verif.body.valida, true);
    });

    await st.test('6.4 Notificaciones del estudiante registradas en tiempo real', async () => {
      const res = await request(app)
        .get('/api/notificaciones')
        .set('Authorization', `Bearer ${studentToken}`);

      assert.equal(res.status, 200);
      assert.ok(res.body.notificaciones.length > 0);

      // Marcar leídas
      const patchRes = await request(app)
        .patch('/api/notificaciones/leer-todas')
        .set('Authorization', `Bearer ${studentToken}`);
      assert.equal(patchRes.status, 200);
    });
  });

  await t.test('3.4 Eliminación de evento por administrador', async () => {
    const res = await request(app)
      .delete(`/api/eventos/${eventoPruebaId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    assert.equal(res.status, 204);

    // Limpieza del evento vencido de prueba
    if (eventoVencidoId) {
      await pool.query('DELETE FROM evento WHERE id_evento = $1', [eventoVencidoId]);
    }
  });

  await pool.end();
});