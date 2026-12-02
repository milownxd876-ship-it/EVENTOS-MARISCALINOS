# Tasks

## 1. Middleware Global de Errores y Directorio Estático

- [x] 1.1 Crear `src/middlewares/errorMiddleware.js` encargado de interceptar excepciones operacionales (`AppError`) y no controladas, retornando respuestas con código correspondiente y cuerpo homogéneo `{ status: 'error', message }`, verificando su exportación nombrada y por defecto.
- [x] 1.2 Crear el directorio `public/` con un archivo base `public/index.html` para habilitar y verificar el despacho de archivos estáticos del frontend desde el servidor Express.

## 2. Desarrollo del Archivo Principal de Arranque (app.js)

- [x] 2.1 Crear `app.js` en la raíz del proyecto configurando la carga de variables de entorno, la inicialización previa de SQLite3 con `initializeDatabase()`, y los middlewares base (`cors()`, `express.json({ limit: '1mb' })`, `express.urlencoded({ extended: true })` y `express.static('public')`).
- [x] 2.2 Montar en `app.js` las rutas versionadas `/api/v1/auth`, `/api/v1/users` y `/api/v1/posts`, configurar el middleware catch-all para rutas inexistentes bajo `/api/*` arrojando error 404, registrar `errorMiddleware` al final de la cadena de Express y habilitar la escucha condicional en `PORT = process.env.PORT || 3000`, exportando `app`.

## 3. Pruebas Automatizadas y Verificación de Integración

- [x] 3.1 Crear la suite de pruebas de integración en `tests/app.test.js` con `node:test` y `supertest`, comprobando la disponibilidad de archivos estáticos, la respuesta a endpoints de la API v1, la captura con 404 de rutas de API inexistentes y la respuesta formateada ante excepciones.
- [x] 3.2 Actualizar el script `test` en `package.json` para incluir `tests/app.test.js` y ejecutar `npm test` comprobando que el 100% de las pruebas pasen satisfactoriamente.
