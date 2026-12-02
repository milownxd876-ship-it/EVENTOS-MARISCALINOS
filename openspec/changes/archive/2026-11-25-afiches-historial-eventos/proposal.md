# Proposal

## Why

Para potenciar la difusión escolar y permitir el seguimiento histórico de las actividades del Colegio Mariscal Cáceres, se requiere implementar los requisitos RF-006 y RF-014:
1. Actualmente los eventos escolares solo muestran ilustraciones prediseñadas por categoría; los docentes y administradores necesitan subir los afiches oficiales diseñados para cada actividad (hasta 5 MB en formato JPG, PNG o WebP) para una presentación profesional y atractiva hacia los estudiantes (RF-014).
2. Una vez culminadas las actividades escolares, los docentes y directivos requieren consultar el archivo histórico de eventos pasados junto con la nómina detallada de estudiantes inscritos para generar estadísticas y reportes oficiales del colegio (RF-006).

## What Changes

- **RF-014: Adjuntar imágenes y afiches promocionales a eventos:**
  - Capacidad para adjuntar afiches promocionales en el formulario de creación y edición de eventos (archivos JPG, PNG y WebP con límite estricto de 5 MB).
  - Almacenamiento estático seguro en `public/uploads/eventos/` y registro en la tabla `imagen_evento`.
  - Despliegue visual del afiche en las tarjetas del catálogo, modal de detalles y vista previa en el panel de administración.
- **RF-006: Historial de eventos pasados y lista de inscritos para archivo:**
  - Endpoint `GET /api/eventos/historial` para consultar eventos que ya concluyeron (`fecha_fin < NOW()` o estado `finalizado`).
  - Endpoint seguro `GET /api/eventos/:id/inscritos` exclusivo para roles `administrador` y `docente`, que devuelve la lista detallada de estudiantes inscritos (nombres, correo, grado, colegio, fecha y estado de constancia).
  - Pestaña o filtro de "Eventos Pasados / Historial" en el catálogo y modal de consulta de la nómina de inscritos en la sección de administración.

## Capabilities

### New Capabilities

*(Ninguna; se amplía la especificación existente `eventos-escolares`).*

### Modified Capabilities

- `eventos-escolares`: Se incorporan formalmente los requisitos **RF-006 (Historial de eventos pasados y lista de inscritos)** y **RF-014 (Adjuntar imágenes o afiches promocionales hasta 5 MB)** con sus respectivos escenarios verificables.

## Impact

- **Backend:** Actualización de `server/routes/eventos.js` para manejo de afiches (con almacenamiento seguro y validación de 5 MB), endpoint de eventos finalizados y consulta de nómina de inscritos.
- **Frontend:** Actualización de `client/src/App.jsx` con input de archivo de imagen, vista previa, renderizado de afiches en tarjetas/modales, filtro de historial y modal de nómina de inscritos.
- **Base de datos:** Utilización de la tabla relacional `imagen_evento` del MER y consultas con JOIN a `inscripcion` y `usuario`.
- **Pruebas:** Nuevas pruebas automatizadas en `tests/afiches-historial.test.js`.

