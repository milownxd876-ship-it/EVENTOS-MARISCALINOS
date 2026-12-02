# Design

## Context

El sistema cuenta con un backend en Node.js/Express y una base de datos PostgreSQL 16 con las tablas `evento`, `inscripcion`, `usuario`, `institucion_educativa` y `constancia`. Actualmente existe autenticación basada en roles (`administrador`, `docente`, `estudiante`). Para la motivación y objetivos funcionales, consultar [proposal.md](proposal.md) y [spec.md](specs/eventos-escolares/spec.md).

## Goals / Non-Goals

**Goals:**
- Generar el archivo de asistencia bajo demanda en memoria y transmitirlo directamente como respuesta HTTP (`text/csv; charset=utf-8`).
- Incluir la marca de orden de bytes UTF-8 BOM (`\uFEFF`) al inicio del archivo para garantizar apertura nativa sin errores de codificación en Microsoft Excel (Windows).
- Implementar sanitización rigurosa de inyección de fórmulas CSV (prevención de ataques CSV Injection / Formula Injection).
- Restringir el acceso estrictamente a usuarios autenticados con rol `administrador` o `docente`.
- Incorporar botón de descarga en la interfaz de React con nombrado automático `asistencia-evento-<id>-<fecha>.csv`.

**Non-Goals:**
- Generación de archivos binarios propietarios `.xlsx` mediante librerías pesadas como `exceljs` o `sheetjs/xlsx` (CSV estructurado con BOM cubre el 100% de la interoperabilidad requerida con cero sobrecarga de dependencias).
- Procesamiento en segundo plano mediante colas de tareas (la escala de inscripciones por evento escolar es de decenas a centenas, respondiendo en milisegundos).
- Modificación del esquema de base de datos o creación de nuevas tablas/migraciones DDL.

## Decisions

### 1. Formato CSV con BOM UTF-8 vs XLSX binario
- **Decisión:** Utilizar formato CSV con prefijo `\uFEFF` (Byte Order Mark) y delimitador estándar de comas.
- **Razón:** Microsoft Excel en Windows interpreta por defecto los archivos CSV en ANSI/Windows-1252 a menos que contengan el BOM UTF-8. Al incluir `\uFEFF`, Excel detecta inmediatamente UTF-8, mostrando correctamente tildes, eñes y caracteres como `5.° A`. Además, no introduce dependencias de paquetes npm pesados ni vulnerabilidades de terceros.
- **Alternativas consideradas:**
  - *Librería `xlsx` / `exceljs`:* Aumentaría el tamaño del bundle del servidor en más de 20MB y añadiría complejidad de mantenimiento innecesaria para un listado tabular simple.

### 2. Serializador seguro con sanitización contra CSV Injection (RFC 4180 + Formula Shield)
- **Decisión:** Implementar un helper puro en el backend `serializeCsv(headers, rows)` que:
  1. Escape comillas dobles internas duplicándolas (`"` $\to$ `""`) y envuelva en comillas cualquier celda con comas, saltos de línea o comillas.
  2. Detecte si el valor inicia con caracteres de comando (`=`, `+`, `-`, `@`, `\t`, `\r`) y le anteponga un apóstrofe `'` para neutralizar ejecución de macros o fórmulas si un usuario malicioso registrara nombres como `=cmd|' /C calc'!A0`.
- **Alternativas consideradas:**
  - *Concatenación simple de cadenas:* Vulnerable a inyección de fórmulas y propenso a rotura de columnas si un nombre o institución contiene comas.

### 3. Consulta de datos optimizada en SQL
- **Decisión:** Una única consulta `SELECT` con `INNER JOIN usuario` y `LEFT JOIN` a `institucion_educativa` y `constancia`, filtrada por `i.id_evento = $1` y ordenada por `u.apellidos ASC, u.nombres ASC`.
- **Razón:** Garantiza orden alfabético estandarizado para el control de asistencia físico y recupera toda la información requerida en una sola lectura eficiente.

### 4. Descarga en Frontend mediante Blob y enlace temporal
- **Decisión:** El cliente React realiza una petición autenticada (con token Bearer en `Authorization`), recibe el Blob con tipo MIME `text/csv`, genera una URL de objeto (`window.URL.createObjectURL(blob)`) y simula el clic de un elemento `<a>` temporal con el atributo `download`.
- **Razón:** Mantiene la protección del endpoint con cabeceras de autorización HTTP sin exponer URLs directas no autenticadas en etiquetas `<a>`.

## Risks / Trade-offs

- **[Incompatibilidad regional de separadores en Excel (coma vs punto y coma)]** $\to$ *Mitigación:* Se añade la directiva estándar `sep=,\r\n` o se asegura la codificación RFC 4180 estándar con entrecomillado total de columnas, garantizando apertura en Excel en español y software como Google Sheets o LibreOffice Calc.
- **[Ataques de CSV Formula Injection]** $\to$ *Mitigación:* Se sanitiza activamente cada celda de texto escapando cualquier prefijo de fórmula con apóstrofe antepuesto (`'`).
- **[Filtración de datos sensibles de menores]** $\to$ *Mitigación:* El endpoint no exporta contraseñas ni hashes, únicamente datos institucionales visibles en el padrón escolar, y está protegido por doble middleware de autenticación y rol.

## Migration Plan

No se requiere migración de base de datos ni modificaciones en tablas existentes. El cambio es puramente a nivel de aplicación (servicios backend, ruta segura y componente frontend) y no genera tiempo de inactividad ni incompatibilidad con versiones previas.

