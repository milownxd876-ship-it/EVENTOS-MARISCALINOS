/**
 * scripts/seed-eventos-demo.js
 * Crea 5 eventos de demostración en distintos estados para poblar el catálogo.
 * Idempotente: detecta duplicados por título exacto antes de insertar.
 * Uso: node scripts/seed-eventos-demo.js
 */
import 'dotenv/config';
import { pool, withTransaction } from '../server/db.js';

// Títulos únicos fijos para detectar duplicados en re-ejecuciones
const EVENTOS_DEMO = [
  {
    titulo: '[DEMO] Festival de Talentos Mariscalinos 2026',
    descripcion: 'Gran muestra artística y cultural del Colegio Mariscal Cáceres. Presentaciones de danza, música y teatro.',
    categoria: 'Cultura',
    lugar: 'Auditorio Principal',
    diasDesdeHoy: 10,
    duracionHoras: 4,
    diasLimite: 7,
    cupoMaximo: 80,
    esDestacado: true,
    esAbierto: false,
    estado: 'activo',
  },
  {
    titulo: '[DEMO] Olimpiada de Matemáticas 2026',
    descripcion: 'Competencia matemática para estudiantes de 4° y 5° de secundaria. Prueba individual y grupal.',
    categoria: 'Académico',
    lugar: 'Sala de Innovación',
    diasDesdeHoy: 5,
    duracionHoras: 3,
    diasLimite: 2,
    cupoMaximo: 2, // Cupo pequeño para simular agotado
    esDestacado: false,
    esAbierto: false,
    estado: 'activo',
  },
  {
    titulo: '[DEMO] Campeonato Interescolar de Fútbol 2026',
    descripcion: 'Torneo de fútbol abierto a colegios aliados. Fase clasificatoria y final.',
    categoria: 'Deporte',
    lugar: 'Loza Deportiva',
    diasDesdeHoy: 15,
    duracionHoras: 6,
    diasLimite: -2, // Límite ya venció
    cupoMaximo: 60,
    esDestacado: true,
    esAbierto: true,
    estado: 'activo',
  },
  {
    titulo: '[DEMO] Exposición de Ciencias 2026',
    descripcion: 'Feria científica con proyectos de investigación presentados por los estudiantes de secundaria.',
    categoria: 'Ciencia',
    lugar: 'Patio Central',
    diasDesdeHoy: -15, // Ya ocurrió
    duracionHoras: 5,
    diasLimite: -20,
    cupoMaximo: 50,
    esDestacado: false,
    esAbierto: false,
    estado: 'finalizado',
  },
  {
    titulo: '[DEMO] Taller de Pintura y Arte 2026',
    descripcion: 'Taller práctico de técnicas de pintura acuarela y acrílica. Materiales incluidos.',
    categoria: 'Arte',
    lugar: 'Sala de Arte',
    diasDesdeHoy: 20,
    duracionHoras: 2,
    diasLimite: 17,
    cupoMaximo: 25,
    esDestacado: false,
    esAbierto: true,
    estado: 'activo',
  },
];

await withTransaction(async (client) => {
  // Obtener admin para usar como creador
  const { rows: admins } = await client.query(
    "SELECT id_usuario, id_ie FROM usuario WHERE correo = 'admin@mariscal.edu.pe' OR correo = 'director@mariscal.edu.pe' LIMIT 1",
  );
  if (!admins.length) throw new Error('No se encontró usuario admin. Ejecuta db:seed y seed:asistentes primero.');
  const { id_usuario: idAdmin, id_ie: idIe } = admins[0];

  // Mapa de categorías
  const { rows: cats } = await client.query('SELECT id_categoria, nombre FROM categoria');
  const catId = Object.fromEntries(cats.map((c) => [c.nombre, c.id_categoria]));

  let creados = 0;
  let existentes = 0;

  for (const ev of EVENTOS_DEMO) {
    // Verificar si ya existe por título
    const { rows: existe } = await client.query(
      'SELECT id_evento FROM evento WHERE titulo = $1',
      [ev.titulo],
    );
    if (existe.length) {
      console.log(`  ~ Ya existe: ${ev.titulo}`);
      existentes++;
      continue;
    }

    const ahora = new Date();
    const fechaInicio = new Date(ahora.getTime() + ev.diasDesdeHoy * 86400000);
    const fechaFin = new Date(fechaInicio.getTime() + ev.duracionHoras * 3600000);
    const fechaLimite = new Date(ahora.getTime() + ev.diasLimite * 86400000);

    const { rows: eventoCreado } = await client.query(
      `INSERT INTO evento (
        id_ie, id_creador, id_categoria, titulo, descripcion, lugar,
        fecha_inicio, fecha_fin, fecha_limite_inscripcion, cupo_maximo,
        es_abierto_otras_ie, es_destacado, estado
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING id_evento`,
      [
        idIe, idAdmin, catId[ev.categoria] || 1,
        ev.titulo, ev.descripcion, ev.lugar,
        fechaInicio.toISOString(), fechaFin.toISOString(), fechaLimite.toISOString(),
        ev.cupoMaximo, ev.esAbierto, ev.esDestacado, ev.estado,
      ],
    );
    const idEvento = eventoCreado[0].id_evento;
    console.log(`  ✓ Creado: ${ev.titulo} (id=${idEvento})`);
    creados++;

    // Para el evento de Olimpiada (cupo=2): inscribir a lucia y jose para simular cupo agotado
    if (ev.titulo.includes('Olimpiada')) {
      const { rows: lucia } = await client.query(
        "SELECT id_usuario FROM usuario WHERE correo = 'lucia.quispe@mariscal.edu.pe'",
      );
      const { rows: jose } = await client.query(
        "SELECT id_usuario FROM usuario WHERE correo = 'jose.mamani@mariscal.edu.pe'",
      );
      for (const u of [lucia[0], jose[0]].filter(Boolean)) {
        const { rows: insc } = await client.query(
          "INSERT INTO inscripcion (id_usuario, id_evento) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING id_inscripcion",
          [u.id_usuario, idEvento],
        );
        if (insc.length) {
          const codigo = `MC-E${idEvento}-${insc[0].id_inscripcion}-DEMO`;
          await client.query(
            "INSERT INTO constancia (id_inscripcion, codigo_verificacion, url_pdf) VALUES ($1,$2,$3)",
            [insc[0].id_inscripcion, codigo, `/api/inscripciones/${insc[0].id_inscripcion}/constancia`],
          );
        }
      }
      console.log(`    → Inscripciones demo generadas (cupo agotado)`);
    }

    // Para el evento finalizado: inscribir y marcar como finalizado
    if (ev.estado === 'finalizado') {
      const { rows: lucia } = await client.query(
        "SELECT id_usuario FROM usuario WHERE correo = 'lucia.quispe@mariscal.edu.pe'",
      );
      if (lucia.length) {
        const { rows: insc } = await client.query(
          "INSERT INTO inscripcion (id_usuario, id_evento) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING id_inscripcion",
          [lucia[0].id_usuario, idEvento],
        );
        if (insc.length) {
          const codigo = `MC-E${idEvento}-${insc[0].id_inscripcion}-HIST`;
          await client.query(
            "INSERT INTO constancia (id_inscripcion, codigo_verificacion, url_pdf) VALUES ($1,$2,$3)",
            [insc[0].id_inscripcion, codigo, `/api/inscripciones/${insc[0].id_inscripcion}/constancia`],
          );
        }
      }
    }
  }

  console.log(`\nResumen: ${creados} eventos creados, ${existentes} ya existían.`);
});

console.log('\n✓ Seed de eventos demo completado.');
await pool.end();
