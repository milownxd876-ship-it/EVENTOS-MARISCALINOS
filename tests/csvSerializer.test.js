/**
 * tests/csvSerializer.test.js
 * Pruebas unitarias del módulo csvSerializer.
 * Ejecutar: node --test tests/csvSerializer.test.js
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escaparCelda, serializarCsv } from '../server/utils/csvSerializer.js';

// ---------------------------------------------------------------------------
// escaparCelda
// ---------------------------------------------------------------------------

describe('escaparCelda — caracteres especiales en español', () => {
  it('conserva tildes sin modificar', () => {
    assert.equal(escaparCelda('María'), 'María');
  });

  it('conserva eñes sin modificar', () => {
    assert.equal(escaparCelda('Muñoz'), 'Muñoz');
  });

  it('conserva grados escolares como "5.° A"', () => {
    assert.equal(escaparCelda('5.° A'), '5.° A');
  });

  it('envuelve en comillas una celda que contiene una coma', () => {
    assert.equal(escaparCelda('Apellido, Nombre'), '"Apellido, Nombre"');
  });

  it('duplica comillas internas y envuelve la celda', () => {
    assert.equal(escaparCelda('dijo "hola"'), '"dijo ""hola"""');
  });

  it('envuelve en comillas si hay salto de línea interno', () => {
    const resultado = escaparCelda('línea1\nlínea2');
    assert.equal(resultado, '"línea1\nlínea2"');
  });
});

describe('escaparCelda — sanitización CSV Injection', () => {
  it('antepone apóstrofe ante fórmulas que empiezan con =', () => {
    assert.equal(escaparCelda('=SUM(A1)'), "'=SUM(A1)");
  });

  it('antepone apóstrofe ante fórmulas que empiezan con +', () => {
    assert.equal(escaparCelda('+CMD'), "'+CMD");
  });

  it('antepone apóstrofe ante fórmulas que empiezan con -', () => {
    assert.equal(escaparCelda('-1+2'), "'-1+2");
  });

  it('antepone apóstrofe ante fórmulas que empiezan con @', () => {
    assert.equal(escaparCelda('@SUM'), "'@SUM");
  });

  it('no modifica valores que no inician con caracteres de fórmula', () => {
    assert.equal(escaparCelda('Rodríguez'), 'Rodríguez');
    assert.equal(escaparCelda('100'), '100');
  });
});

describe('escaparCelda — valores nulos y vacíos', () => {
  it('devuelve cadena vacía para null', () => {
    assert.equal(escaparCelda(null), '');
  });

  it('devuelve cadena vacía para undefined', () => {
    assert.equal(escaparCelda(undefined), '');
  });

  it('convierte números a string', () => {
    assert.equal(escaparCelda(42), '42');
  });
});

// ---------------------------------------------------------------------------
// serializarCsv
// ---------------------------------------------------------------------------

describe('serializarCsv — estructura general', () => {
  it('inicia con BOM UTF-8', () => {
    const csv = serializarCsv(['Col'], [['valor']]);
    assert.ok(csv.startsWith('\uFEFF'), 'El CSV debe comenzar con BOM UTF-8');
  });

  it('incluye los encabezados en la primera línea', () => {
    const csv = serializarCsv(['Nombres', 'Apellidos'], []);
    const lines = csv.replace('\uFEFF', '').split('\r\n');
    assert.equal(lines[0], 'Nombres,Apellidos');
  });

  it('usa CRLF como separador de líneas (RFC 4180)', () => {
    const csv = serializarCsv(['A'], [['1'], ['2']]);
    assert.ok(csv.includes('\r\n'), 'Debe usar CRLF');
  });

  it('genera correctamente filas múltiples', () => {
    const csv = serializarCsv(
      ['N°', 'Nombres', 'Apellidos'],
      [
        ['1', 'Ana', 'García'],
        ['2', 'Luis', 'Muñoz'],
      ],
    );
    const lines = csv.replace('\uFEFF', '').split('\r\n');
    assert.equal(lines.length, 3); // encabezado + 2 filas
    assert.equal(lines[1], '1,Ana,García');
    assert.equal(lines[2], '2,Luis,Muñoz');
  });

  it('escapa correctamente celdas con comas dentro de las filas', () => {
    const csv = serializarCsv(['Institución'], [['I.E. Mariscal, Lima']]);
    assert.ok(csv.includes('"I.E. Mariscal, Lima"'));
  });

  it('neutraliza fórmulas dentro de filas', () => {
    const csv = serializarCsv(['Nombre'], [['=MALICIOUS()']]);
    assert.ok(csv.includes("'=MALICIOUS()"));
  });
});
