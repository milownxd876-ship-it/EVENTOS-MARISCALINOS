# Tasks

## 1. Backend: Almacenamiento y subida de afiches promocionales (RF-014)

- [x] 1.1 Configurar el directorio `public/uploads/eventos/`, montar el servicio de archivos estáticos en `server/app.js` y crear el helper de procesamiento y validación de afiches (máximo 5 MB, formatos JPG, PNG, WebP), y verificar que guarde el archivo y retorne su ruta relativa
- [x] 1.2 Implementar el endpoint `POST /api/eventos/:id/imagen` protegido con `authRequired` y `requireRole('administrador', 'docente')`, registrando la imagen en la tabla `imagen_evento` y exponiendo el campo `url_imagen` en `GET /api/eventos`, y verificar con curl
- [x] 1.3 Implementar pruebas automatizadas en `tests/afiches.test.js` que verifiquen la subida exitosa, el rechazo de archivos que superen los 5 MB y el bloqueo de extensiones inválidas, comprobando con `node --test tests/afiches.test.js`

## 2. Backend: Historial de eventos y nómina de inscritos (RF-006)

- [x] 2.1 Implementar el endpoint `GET /api/eventos/historial` en `server/routes/eventos.js` para retornar eventos cuya fecha de fin ya venció (`fecha_fin < NOW()` o estado `finalizado`), y verificar que retorne los eventos históricos esperados
- [x] 2.2 Implementar el endpoint `GET /api/eventos/:id/inscritos` protegido con `authRequired` y `requireRole('administrador', 'docente')`, uniendo `inscripcion`, `usuario`, `institucion_educativa` y `constancia` ordenados alfabéticamente, y verificar su respuesta JSON
- [x] 2.3 Implementar pruebas automatizadas en `tests/historial-inscritos.test.js` verificando la consulta de eventos pasados, respuesta 200 para administradores con la nómina de estudiantes y rechazo 403 para rol estudiante, comprobando con `node --test tests/historial-inscritos.test.js`

## 3. Frontend: Integración visual de afiches e historial de inscritos (RF-006, RF-014)

- [x] 3.1 Integrar el campo de carga de afiches con vista previa interactiva en el formulario de creación/edición de eventos en `client/src/App.jsx`, permitiendo subir imágenes de hasta 5 MB, y verificar su funcionamiento en el panel de administración
- [x] 3.2 Actualizar las tarjetas de eventos y el modal de detalles en `client/src/App.jsx` para exhibir el afiche promocional subido, manteniendo la ilustración por categoría como fallback cuando no exista imagen, y verificar su presentación
- [x] 3.3 Añadir la opción de filtrado "Eventos Pasados / Historial" en el catálogo escolar y el botón "Ver Nómina de Inscritos" en el panel administrativo con un modal detallado de participantes, y verificar su interacción en el navegador

## Workflow follow-up

- Ejecutar la suite completa de pruebas del proyecto (`npm test`) para garantizar cero regresiones en los endpoints existentes.
- Validar la conformidad del cambio con `openspec validate afiches-historial-eventos --strict`.
