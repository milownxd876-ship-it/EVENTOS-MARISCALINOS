/**
 * csvSerializer.js
 * Serialización de datos a formato CSV compatible con Microsoft Excel.
 * - BOM UTF-8 (\uFEFF) para apertura correcta en Excel Windows
 * - Escape RFC 4180: comillas internas duplicadas, celdas con comas/saltos entre comillas
 * - Sanitización CSV Injection: apóstrofe ante =, +, -, @, \t, \r
 */

/** Caracteres que inician fórmulas en hojas de cálculo */
const FORMULA_CHARS = new Set(['=', '+', '-', '@', '\t', '\r']);

/**
 * Sanitiza y escapa una celda individual según RFC 4180 y Formula Shield.
 * @param {unknown} valor
 * @returns {string}
 */
export function escaparCelda(valor) {
  if (valor === null || valor === undefined) return '';
  const str = String(valor);

  // Sanitización de inyección de fórmulas
  const sanitizado = FORMULA_CHARS.has(str[0]) ? `'${str}` : str;

  // Escape RFC 4180: si contiene coma, comillas o salto de línea → envolver en comillas y duplicar comillas internas
  if (sanitizado.includes('"') || sanitizado.includes(',') || sanitizado.includes('\n') || sanitizado.includes('\r')) {
    return `"${sanitizado.replace(/"/g, '""')}"`;
  }

  return sanitizado;
}

/**
 * Serializa encabezados y filas a string CSV con BOM UTF-8.
 * @param {string[]} encabezados - Nombres de las columnas
 * @param {Array<Array<unknown>>} filas - Arreglo de filas (cada fila es un arreglo de valores)
 * @returns {string} CSV completo listo para enviar como respuesta HTTP
 */
export function serializarCsv(encabezados, filas) {
  const lineas = [];

  // Fila de encabezados
  lineas.push(encabezados.map(escaparCelda).join(','));

  // Filas de datos
  for (const fila of filas) {
    lineas.push(fila.map(escaparCelda).join(','));
  }

  // BOM UTF-8 + contenido con CRLF (RFC 4180)
  return '\uFEFF' + lineas.join('\r\n');
}
