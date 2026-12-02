# Design

## Context

El proyecto `eventos-mariscalinos` ha desarrollado de forma modular sus componentes principales: modelos (`userModel`, `postModel`), controladores (`authController`, `userController`, `postController`), utilidades de seguridad (`hash`, `token`, `AppError`, `asyncHandler`, `response`) y enrutadores (`authRoutes`, `userRoutes`, `postRoutes`).

Actualmente, no existe un punto de entrada unificado `app.js` en la raíz que ensamble estos componentes, configure middlewares globales, sirva los archivos estáticos de la interfaz web (`public/`) y gestione de forma homogénea los errores operativos mediante `errorMiddleware`.

## Goals / Non-Goals

**Goals:**
- Crear el archivo principal `app.js` en la raíz del proyecto.
- Ejecutar `initializeDatabase()` de `src/config/initDb.js` para asegurar que las tablas y llaves foráneas de SQLite3 estén listas antes de admitir tráfico HTTP.
- Configurar middlewares base: `cors()`, `express.json({ limit: '1mb' })` y `express.urlencoded({ extended: true })`.
- Exponer el directorio estático `public/` mediante `express.static` para servir páginas HTML, estilos CSS y scripts cliente.
- Montar las rutas REST versionadas bajo los prefijos canónicos: `/api/v1/auth`, `/api/v1/users` y `/api/v1/posts`.
- Interceptar rutas de API inexistentes (`/api/*`) retornando `AppError('Ruta no encontrada', 404)`.
- Implementar y registrar el middleware global de errores `src/middlewares/errorMiddleware.js` al final de la cadena.
- Configurar el arranque HTTP en el puerto dinámico `PORT` (`process.env.PORT || 3000`) exportando `app` para integración y pruebas con `supertest`.

**Non-Goals:**
- Desarrollar la lógica de negocio ni vistas avanzadas del frontend (esto pertenece a fases de cliente).
- Modificar las firmas o lógica interna de los controladores existentes.

## Decisions

### 1. Uso de ES Modules con compatibilidad nativa
- **Decisión**: Implementar `app.js` utilizando sintaxis estándar ES Modules (`import`/`export`) en coherencia con `"type": "module"` en `package.json`.
- **Detalle**: Para resolver la ruta del directorio `public/`, se utiliza `path.dirname(fileURLToPath(import.meta.url))` para emular `__dirname` en ESM. Las variables de entorno se cargan con `dotenv.config()` o `import 'dotenv/config'`.
- **Alternativas consideradas**: Usar CommonJS (`require`). Se descartó porque provocaría incompatibilidad con las dependencias ESM del proyecto.

### 2. Exportación de `app` y control de arranque del servidor
- **Decisión**: Exportar la instancia `app` (por defecto y nombrada) para permitir que suites de pruebas (como `supertest`) monten la aplicación en memoria sin bloquear puertos reales. Iniciar `app.listen()` cuando el archivo se ejecute como script principal o mediante comando de arranque.
- **Alternativas consideradas**: Ejecutar `app.listen()` sin exportar la aplicación. Se descartó porque impediría la ejecución fluida de pruebas automatizadas con supertest.

### 3. Middleware Global de Errores (`src/middlewares/errorMiddleware.js`)
- **Decisión**: Crear el módulo `src/middlewares/errorMiddleware.js` con la firma `(err, req, res, next)`. Extraer `err.statusCode || 500` y devolver la respuesta estandarizada:
  ```json
  {
    "status": "error",
    "message": "..."
  }
  ```
- **Alternativas consideradas**: Respuestas en texto plano o formatos dispares. Se descartó para respetar el contrato homogéneo de la API REST del sistema.

### 4. Manejador Catch-All para `/api/*`
- **Decisión**: Registrar un middleware `app.all('/api/*', (req, res, next) => next(new AppError('Ruta no encontrada', 404)))` colocado inmediatamente después del montaje de rutas y antes del middleware de errores.
- **Alternativas consideradas**: Manejador universal `*`. Se optó por enfocar en `/api/*` para permitir que el frontend o recursos estáticos se manejen adecuadamente.

## Risks / Trade-offs

- **[Riesgo]** Conflicto de puertos durante ejecución local o en pruebas.
  - **Mitigación**: `PORT` configurable vía variable de entorno `process.env.PORT || 3000` y exportación de `app` para pruebas con puertos efímeros en supertest.
- **[Riesgo]** Directorio `public/` ausente en clonaciones limpias del repositorio.
  - **Mitigación**: Asegurar la existencia de la carpeta `public/` con un archivo índice inicial (`index.html`) para evitar excepciones al invocar `express.static`.
