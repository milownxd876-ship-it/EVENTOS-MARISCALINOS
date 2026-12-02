# Tasks

## 1. Backend: Módulo de serialización CSV y pruebas unitarias

- [x] 1.1 Crear el módulo utilitario `server/utils/csvSerializer.js` con soporte para BOM UTF-8 (`\uFEFF`), escape RFC 4180 y sanitización de inyección de fórmulas (apóstrofe `'` ante `=`, `+`, `-`, `@`), y verificar que exporte correctamente encabezados y filas
- [x] 1.2 Implementar pruebas unitarias en `tests/csvSerializer.test.js` que evalúen tildes, eñes, comillas internas, separadores de coma y neutralización de fórmulas, y verificar su aprobación con `node --test tests/csvSerializer.test.js`

## 2. Backend: Endpoint de exportación de asistencia y control de acceso

- [x] 2.1 Implementar la consulta SQL en `server/routes/eventos.js` para recuperar inscritos por evento uniendo `inscripcion`, `usuario`, `institucion_educativa` y `constancia` ordenados alfabéticamente por apellido y nombre, y verificar la estructura del dataset
- [x] 2.2 Registrar y configurar el endpoint `GET /api/eventos/:id/exportar-asistencia` protegido con `authRequired` y `requireRole('administrador', 'docente')`, configurando cabeceras HTTP `Content-Type: text/csv; charset=utf-8` y `Content-Disposition`, y verificar su funcionamiento con curl
- [x] 2.3 Añadir pruebas de integración en `tests/exportarAsistencia.test.js` comprobando respuesta 200 con contenido CSV para rol administrador/docente, 403 para rol estudiante y 401 para solicitudes sin autenticación, y verificar con `node --test tests/exportarAsistencia.test.js`

## 3. Frontend: Botón y flujo de descarga de asistencia

- [x] 3.1 Implementar la función de descarga autenticada mediante Blob en `client/src/App.jsx` que envíe el token JWT y cree un enlace de descarga temporal con nombre `asistencia-evento-<id>-<fecha>.csv`, y verificar su lógica de guardado
- [x] 3.2 Añadir el botón visual "Descargar Asistencia (CSV)" en la tabla/panel de administración de eventos en `client/src/App.jsx`, visible exclusivamente para usuarios con rol `administrador` o `docente`, y verificar su renderizado condicional
- [x] 3.3 Realizar prueba de integración end-to-end simulando la descarga de asistencia con el servidor en ejecución y comprobar la integridad del archivo CSV descargado

## Workflow follow-up

- Ejecutar la suite completa de pruebas del proyecto (`npm test`) para garantizar cero regresiones en los endpoints del MVP.
- Validar la conformidad del cambio con `openspec validate exportar-asistencia-csv --strict`.

