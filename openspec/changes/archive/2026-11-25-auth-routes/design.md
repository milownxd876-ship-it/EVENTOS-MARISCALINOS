# Design

## Context

El backend de Eventos Mariscalinos está construido sobre Express en Node.js configurado con ES Modules (`"type": "module"`). El controlador de autenticación (`src/controllers/authController.js`) ya implementa las acciones `register` y `login` encargadas de la validación, lógica de negocio y persistencia. Para mantener una arquitectura limpia y desacoplada, se requiere un módulo de rutas (`src/routes/authRoutes.js`) que asocie los métodos HTTP con los controladores sin incluir lógica de negocio ni acceso a datos. Véase `proposal.md` para la motivación y `specs/auth-routing/spec.md` para las especificaciones de comportamiento.

## Goals / Non-Goals

**Goals:**
- Implementar `src/routes/authRoutes.js` utilizando `express.Router()`.
- Asociar de forma explícita y declarativa `POST /register` a `register` y `POST /login` a `login`.
- Mantener el principio de responsabilidad única (SRP), asegurando que el archivo de rutas solo contenga configuración de endpoints.
- Exportar el enrutador en formato ES Modules listo para su montaje bajo el prefijo `/api/v1/auth`.

**Non-Goals:**
- Configuración global del servidor Express (gestionada en `app.js`).
- Definición de rutas protegidas de usuario (como `/profile`, `/me`), las cuales requerirán `authMiddleware.js`.
- Gestión de rate limiting o middlewares de validación de esquemas JSON (fuera del alcance específico de este enrutador).

## Decisions

### 1. Desacoplamiento estricto de Transporte y Lógica (SRP)
- **Decisión:** El archivo `src/routes/authRoutes.js` contendrá únicamente la instanciación de `Router()` y las llamadas `.post('/register', register)` y `.post('/login', login)`.
- **Razón:** Cumplir estrictamente con SRP. Cualquier cambio en las reglas de negocio o consultas SQL se mantiene confinado en los controladores y modelos.

### 2. Convención de rutas relativas y prefijo canónico
- **Decisión:** Definir las rutas relativas como `/register` y `/login` dentro del router.
- **Razón:** Permite que el prefijo base sea configurado de forma flexible en la aplicación principal (`app.use('/api/v1/auth', authRoutes)`), resultando en los endpoints canónicos `/api/v1/auth/register` y `/api/v1/auth/login`.

### 3. Doble exportación ES Modules
- **Decisión:** Exportar el enrutador tanto por defecto (`export default router`) como nombrado (`export { router as authRoutes, router }`).
- **Razón:** Facilita la interoperabilidad y consistencia en las importaciones de la aplicación principal y las suites de pruebas.

## Risks / Trade-offs

- **[Riesgo: Discrepancia en prefijo de rutas]** → **Mitigación:** Documentar la tabla canónica de rutas (`/api/v1/auth/...`) y verificarla en la suite de pruebas unitarias/integración montando el router con su prefijo oficial.

## Migration Plan

1. Crear el directorio `src/routes/` si no existe.
2. Crear `src/routes/authRoutes.js`.
3. Crear suite de pruebas `tests/authRoutes.test.js` verificando el montaje del router sobre una instancia de Express con Supertest.
4. Integrar en la suite general de pruebas `npm test`.
