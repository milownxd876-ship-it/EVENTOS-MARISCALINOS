# Proposal

## Why

El sistema escolar requiere un punto de entrada centralizado (`app.js`) que orqueste la inicialización de la base de datos relacional SQLite3, aplique middlewares de seguridad y parseo, exponga todas las rutas de la API REST bajo la versión `/api/v1`, sirva los archivos web estáticos del frontend (`public/`) y gestione de manera unificada los errores del servidor antes de iniciar la escucha de peticiones HTTP en el entorno escolar.

## What Changes

- **Inicialización de entorno y SQLite3**: Carga de variables de entorno mediante `dotenv` e invocación de `initializeDatabase()` antes de que la aplicación Express acepte tráfico HTTP.
- **Configuración de middlewares base**: Configuración de `cors()`, `express.json()` (con límite de tamaño para evitar desbordamientos) y `express.urlencoded({ extended: true })`.
- **Servidor de archivos estáticos**: Configuración de `express.static` apuntando al directorio `public/` para despachar páginas HTML, hojas de estilo CSS y scripts de cliente Vanilla JS.
- **Montaje modular de rutas REST**:
  - `/api/v1/auth` -> `authRoutes`
  - `/api/v1/users` -> `userRoutes`
  - `/api/v1/posts` -> `postRoutes`
- **Manejador de rutas no encontradas (404)**: Captura de peticiones a endpoints no registrados bajo `/api/*` respondiendo con `AppError('Ruta no encontrada', 404)`.
- **Middleware global de errores (`errorMiddleware.js`)**: Creación y registro de `src/middlewares/errorMiddleware.js` al final de la cadena de middlewares para formatear cualquier fallo en una respuesta JSON estándar con `status: 'error'`.
- **Arranque y escucha del servidor HTTP**: Configuración de `app.listen(PORT, ...)` con puerto configurable por variable de entorno `PORT` (por defecto `3000`) mostrando en consola la URL local y el modo de ejecución.

## Capabilities

### New Capabilities
- `server-application`: Inicialización, configuración de middlewares globales, servicio de archivos estáticos, montaje de rutas `/api/v1/*` y manejo centralizado de errores del servidor Express.

### Modified Capabilities
<!-- No se modifican los requerimientos funcionales existentes de eventos escolares -->

## Impact

- **Código Afectado**:
  - Creación del archivo raíz `app.js`.
  - Creación del middleware `src/middlewares/errorMiddleware.js`.
  - Creación o preparación del directorio estático `public/`.
  - Archivos de prueba `tests/app.test.js`.
  - `package.json` para script de inicio/prueba.
- **APIs**: Exposición unificada de `/api/v1/auth`, `/api/v1/users`, `/api/v1/posts` y manejo estándar de 404 en `/api/*`.
- **Dependencias**: Utiliza `express`, `cors`, `dotenv`, `sqlite3` existentes en el proyecto.
