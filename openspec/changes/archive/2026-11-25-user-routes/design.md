# Design

## Context

El sistema ya dispone del middleware de control de acceso [src/middlewares/authMiddleware.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/middlewares/authMiddleware.js) y del controlador de usuarios [src/controllers/userController.js](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/src/controllers/userController.js). Este diseño establece la estructura declarativa del enrutador `src/routes/userRoutes.js` bajo el Principio de Responsabilidad Única (SRP). Véase [proposal.md](file:///c:/Users/PC02-LAB4/EVENTOS-MARISCALINOS/openspec/changes/user-routes/proposal.md).

## Goals / Non-Goals

**Goals:**
- Centralizar y declarar exclusivamente la asociación de rutas HTTP hacia sus controladores respectivos sin contener lógica de negocio ni consultas a base de datos.
- Proteger el 100% de las rutas del enrutador mediante la aplicación inicial de `router.use(authenticateToken)` (RN-02).
- Garantizar el orden estricto de registro de rutas para evitar colisiones: registrar rutas fijas (`/me`, `/search`) antes de la ruta parametrizada (`/:id`).
- Mapear las operaciones REST:
  - `GET /me` → `getMyProfile`
  - `PUT /me` y `PATCH /me` → `updateMyProfile`
  - `GET /search` → `searchUsers`
  - `GET /:id` → `getUserProfileById`
  - `POST /:id/friends` y `POST /friends/:id` → `connectFriend`
- Exportar el enrutador compatible con ES Modules (`export default router; export { router };`).

**Non-Goals:**
- Montaje del servidor HTTP o listen de puertos.
- Lógica de persistencia o sanitización de datos (delegada al controlador y modelo).

## Decisions

### 1. Aplicación centralizada del middleware de autenticación
- **Decisión:** Registrar `router.use(authenticateToken)` inmediatamente después de instanciar `express.Router()`.
- **Razón:** Asegura que ninguna ruta agregada a este enrutador quede desprotegida por omisión accidental, cumpliendo estrictamente con la regla RN-02 de acceso restringido a la red escolar.
- **Alternativas consideradas:** Aplicar `authenticateToken` individualmente a cada endpoint (`router.get('/me', authenticateToken, ...)`); descartado por ser propenso a errores humanos en caso de ampliaciones futuras.

### 2. Orden riguroso de definición de endpoints (Prevención de colisiones)
- **Decisión:** Definir primero `/me` y `/search` antes de `/:id`.
- **Razón:** El motor de enrutamiento de Express evalúa las rutas secuencialmente. Si `/:id` estuviese registrado antes, una petición a `/api/v1/users/me` sería capturada por `/:id` con `req.params.id = 'me'`, provocando un error 400 de validación en lugar de consultar el perfil propio.
- **Alternativas consideradas:** Usar expresiones regulares en el parámetro `/:id(\\d+)`; aunque viable, el ordenamiento explícito es el estándar canónico en Express y mantiene las rutas limpias y legibles.

### 3. Soporte de alias REST intuitivos
- **Decisión:** Habilitar tanto `PUT /me` como `PATCH /me` para actualización de perfil, y permitir tanto `POST /:id/friends` como `POST /friends/:id` para vinculación de amigos.
- **Razón:** Otorga flexibilidad ergonómica a los clientes frontend (formularios de actualización parcial y navegación por perfiles) respetando la convención de la API.

## Risks / Trade-offs

- **[Riesgo: Inversión accidental en el orden de definición de rutas]** → *Mitigación:* Pruebas de integración HTTP automáticas en `tests/userRoutes.test.js` que envían peticiones a `/me` y `/search` verificando que invoquen a sus respectivos controladores y no a `getUserProfileById`.
- **[Riesgo: Exposición accidental de rutas públicas]** → *Mitigación:* Prueba automatizada específica que envía peticiones sin cabecera `Authorization` a cada ruta expuesta, verificando el rechazo uniforme con código 401.
