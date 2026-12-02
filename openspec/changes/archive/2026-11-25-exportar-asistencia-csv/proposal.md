# Proposal

## Why

El día en que se lleva a cabo un evento escolar en el Colegio Mariscal Cáceres, los docentes y administradores necesitan verificar la asistencia presencial de los estudiantes inscritos de forma ágil y ordenada. Actualmente, el sistema almacena las inscripciones en la base de datos pero no ofrece un mecanismo para descargar la lista completa en un formato portátil de hoja de cálculo (Excel o CSV), lo que obliga a pasar asistencia consultando manualmente la pantalla o transcribiendo datos a mano.

Implementar la exportación directa de la lista de asistencia resuelve esta necesidad inmediata, permitiendo a los organizadores descargar el listado oficial con un solo clic, imprimirlo o abrirlo en Microsoft Excel para el control presencial en la entrada de cada actividad.

## What Changes

- **Endpoint de exportación en Backend (RF-012):** Creación del endpoint seguro `GET /api/eventos/:id/exportar-asistencia`, accesible únicamente para usuarios con rol `administrador` o `docente`.
- **Formato CSV con compatibilidad Excel:** Generación al vuelo de un archivo CSV con codificación UTF-8 y marca de orden de bytes (`\uFEFF` BOM), garantizando que Microsoft Excel abra automáticamente los caracteres especiales en español (tildes, eñes y grados como `5.° A`) sin desconfigurar las columnas.
- **Estructura del archivo de asistencia:** El archivo exportado incluirá:
  - Encabezado con datos del evento (Título, Lugar, Fecha y Hora, Total de inscritos).
  - Columnas tabulares: `N°`, `Nombres`, `Apellidos`, `Correo Institucional`, `Institución Educativa`, `Grado y Sección`, `Fecha de Inscripción`, `Estado`, `Código de Constancia`, `Asistencia [ ]`.
- **Botón de exportación en Frontend:** Incorporación del botón "Descargar Lista (CSV)" en la sección de administración de eventos en la interfaz de React, permitiendo la descarga directa del archivo con nombre descriptivo `asistencia-evento-<id>-<fecha>.csv`.

## Capabilities

### New Capabilities

*(Ninguna; se amplían las capacidades de gestión de eventos ya establecidas).*

### Modified Capabilities

- `eventos-escolares`: Incorpora el requisito formal RF-012 para la generación y descarga del reporte de asistencia de estudiantes en formato CSV/Excel por evento.

## Impact

- **Backend:** Nueva ruta en `server/routes/eventos.js` con consulta SQL optimizada a `inscripcion`, `usuario`, `institucion_educativa` y `constancia`.
- **Seguridad y Permisos:** Ruta protegida mediante los middlewares `authRequired` y `requireRole('administrador', 'docente')`.
- **Frontend:** Añadido de botón y handler de descarga en `client/src/App.jsx`.
- **Dependencias:** Ninguna dependencia externa adicional requerida (la serialización CSV con BOM se realiza de forma nativa en Node.js).

