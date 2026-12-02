# Design

## Context

El sistema cuenta con un backend en Express 5 y PostgreSQL 16 con las tablas `evento`, `imagen_evento`, `inscripcion`, `usuario` e `institucion_educativa`. Actualmente, los eventos se presentan con estilos gráficos e ilustraciones vectoriales según su categoría escolar. Para la motivación y especificaciones formales, consultar [proposal.md](proposal.md) y [spec.md](specs/eventos-escolares/spec.md).

## Goals / Non-Goals

**Goals:**
- Permitir la subida de afiches o imágenes promocionales oficiales (formatos JPG, JPEG, PNG y WebP con tamaño máximo de 5 MB) vinculadas a un evento escolar.
- Almacenar los archivos en el directorio local estático `public/uploads/eventos/`, servido directamente por Express mediante `express.static('public/uploads')` con nombres de archivo seguros (`afiche-<idEvento>-<timestamp>.<ext>`).
- Persistir la URL relativa en la tabla relacional `imagen_evento` con `es_principal = true`.
- Desplegar la imagen en las tarjetas de eventos del catálogo y en el modal de detalles, manteniendo las ilustraciones vectoriales por categoría como fallback cuando el evento no cuente con afiche.
- Implementar el endpoint `GET /api/eventos/historial` para consultar eventos concluidos (`fecha_fin < NOW()` o estado `finalizado`).
- Implementar el endpoint `GET /api/eventos/:id/inscritos` exclusivo para roles `administrador` y `docente`, que devuelva la nómina completa de inscritos con sus datos escolares para archivo y reportes.
- Agregar filtro de "Eventos Pasados / Historial" en el catálogo y modal interactivo de visualización de inscritos en la sección de administración.

**Non-Goals:**
- Almacenamiento en servicios externos de nube de pago (como AWS S3 o Cloudinary); se utiliza almacenamiento local gratuito en el servidor.
- Compresión de imágenes mediante dependencias binarias nativas pesadas de C++ (como `sharp`); se valida tamaño y tipo MIME nativamente en Node.js.
- Modificación de esquemas DDL (la tabla `imagen_evento` ya forma parte del MER inicial).

## Decisions

### 1. Almacenamiento en disco local servido por Express
- **Decisión:** Guardar las imágenes directamente en `public/uploads/eventos/` y servirlas a través de la ruta estática `/uploads/eventos/`.
- **Razón:** Cero costos de infraestructura externa, respuesta de entrega ultrarrápida y compatibilidad total con el servidor local del colegio.
- **Alternativas consideradas:**
  - *Almacenar como base64 en la base de datos:* Aumentaría drásticamente el tamaño de los respaldos de PostgreSQL y degradaría el rendimiento de las consultas.

### 2. Validador y subida de archivos segura
- **Decisión:** Implementar un middleware o ruta de subida en Node.js que valide el tamaño del payload (máximo 5 MB: `5 * 1024 * 1024` bytes) y los tipos MIME permitidos (`image/jpeg`, `image/png`, `image/webp`). El archivo se guarda con nombre sanitizado sin caracteres especiales.
- **Razón:** Previene desbordamiento de memoria, ataques de sobreescritura de archivos y ejecución de scripts maliciosos.

### 3. Consulta de nómina de inscritos con ordenamiento escolar
- **Decisión:** El endpoint `GET /api/eventos/:id/inscritos` ejecuta una consulta `SELECT` con `INNER JOIN usuario` y `LEFT JOIN constancia`, ordenado por `u.apellidos ASC, u.nombres ASC`, entregando el listado en orden alfabético estandarizado para los docentes.
- **Razón:** Facilita la verificación rápida para el archivo escolar y concuerda con las prácticas de registro pedagógico.

## Risks / Trade-offs

- **[Subida de archivos maliciosos renombrados como imágenes]** $\to$ *Mitigación:* Se valida la extensión de archivo, el tipo MIME y se almacena en una carpeta que no ejecuta código del lado del servidor.
- **[Carga de imágenes pesadas en conexiones lentas]** $\to$ *Mitigación:* Se restringe el tamaño a 5 MB como máximo y se añade `loading="lazy"` en las etiquetas `<img>` del catálogo.

## Migration Plan

No se requiere migración de base de datos ni modificaciones DDL en PostgreSQL, ya que la tabla `imagen_evento` fue prevista en el modelo original. Se crea el directorio `public/uploads/eventos/` si no existe al iniciar la aplicación.

