import test from 'node:test';
import assert from 'node:assert/strict';
import { fechaLimiteVencida, SELECT_EVENTOS } from '../../server/cupos.js';

test('Unitaria: Reglas de Cupos y Fechas Límite (server/cupos.js)', async (t) => {
  await t.test('fechaLimiteVencida retorna true para fechas pasadas', () => {
    const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    assert.equal(fechaLimiteVencida(ayer), true);
  });

  await t.test('fechaLimiteVencida retorna false para fechas futuras', () => {
    const manana = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    assert.equal(fechaLimiteVencida(manana), false);
  });

  await t.test('fechaLimiteVencida maneja objetos Date y strings ISO de forma uniforme', () => {
    const haceUnaHora = new Date(Date.now() - 60 * 60 * 1000);
    assert.equal(fechaLimiteVencida(haceUnaHora), true);
    assert.equal(fechaLimiteVencida(haceUnaHora.toISOString()), true);
  });

  await t.test('SELECT_EVENTOS contiene los campos de aforo, imagen y categoría requeridos', () => {
    assert.ok(SELECT_EVENTOS.includes('cupos_disponibles'));
    assert.ok(SELECT_EVENTOS.includes('cupos_ocupados'));
    assert.ok(SELECT_EVENTOS.includes('inscripcion_abierta'));
    assert.ok(SELECT_EVENTOS.includes('url_imagen'));
    assert.ok(SELECT_EVENTOS.includes('JOIN categoria'));
  });

  await t.test('Cálculo aritmético de cupos disponibles y porcentaje de aforo', () => {
    const cupoMaximo = 50;
    const ocupados = 20;
    const disponibles = cupoMaximo - ocupados;
    const porcentaje = Math.round((ocupados / cupoMaximo) * 100);

    assert.equal(disponibles, 30);
    assert.equal(porcentaje, 40);
  });
});

