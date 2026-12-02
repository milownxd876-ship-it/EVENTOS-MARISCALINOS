# Design

## Context

El MVP ya tiene PostgreSQL con las tablas `evento` e `inscripcion` (incluido el índice único parcial `uq_inscripcion_confirmada`), autenticación JWT con roles (`server/auth.js`) y el CRUD de eventos (`server/routes/eventos.js`). El pool y la función `withTransaction` de `server/db.js` ya encapsulan transacciones. Este diseño se apoya en esas piezas y solo agrega el flujo de inscripción. Ver `proposal.md` para la motivación y el delta de spec para el comportamiento exigido.

## Goals / Non-Goals

**Goals:**

- Garantizar que nunca se confirmen más inscripciones que el `cupo_maximo`, incluso con solicitudes simultáneas.
- Reutilizar el modelo relacional existente sin migraciones nuevas.
- Mantener el conteo de cupos exacto y visible en la interfaz tras cada operación.

**Non-Goals:**

- No se generan constancias ni notificaciones en este cambio.
- No se implementan listas de espera, pagos ni reportes.
- No se modifican las reglas de autenticación ni el CRUD administrativo.

## Decisions

1. **Transacción con bloqueo pesimista por evento**
   - *Decisión:* Cada inscripción abre una transacción, bloquea la fila del evento con `SELECT ... FOR UPDATE`, cuenta las inscripciones `confirmada` y solo inserta si hay cupo.
   - *Alternativa descartada:* Verificar con un `COUNT` fuera de la transacción y usar nivel `SERIALIZABLE` global.
   - *Razón:* Evita la sobreventa con mínima contención, limitando el bloqueo a las solicitudes del mismo evento.

2. **Conteo derivado, sin columna de cupos ocupados**
   - *Decisión:* Los cupos disponibles se calculan como `cupo_maximo - COUNT(inscripciones confirmadas)`.
   - *Alternativa descartada:* Mantener una columna `cupos_ocupados` que se actualice en cada operación.
   - *Razón:* Evita desincronización; la cancelación libera el cupo de inmediato sin tareas de mantenimiento.

3. **Cancelación transaccional con validación de fecha límite**
   - *Decisión:* La cancelación actualiza `estado = 'cancelada'` y `fecha_cancelacion` dentro de una transacción, validando antes que la fecha límite no haya vencido y que la inscripción pertenezca al usuario autenticado.
   - *Razón:* La liberación es inmediata y consistente con las reglas de negocio.

4. **Duplicados delegados al índice único parcial**
   - *Decisión:* Se valida en la aplicación y se deja el índice `uq_inscripcion_confirmada` como última barrera; el error `23505` se traduce a un mensaje claro.
   - *Razón:* Doble protección ante carreras de solicitudes del mismo estudiante.

5. **API orientada a eventos e inscripciones**
   - *Decisión:* `POST /api/eventos/:id/inscripciones` (inscribir), `DELETE /api/inscripciones/:id` (cancelar) y `GET /api/mis-inscripciones` (historial básico del usuario autenticado).
   - *Razón:* Sigue el patrón de rutas ya usado en `server/routes/eventos.js` y mantiene los recursos identificables.

## Risks / Trade-offs

- **[Contención al agotarse el último cupo]** → Bloqueo acotado a la fila del evento y transacción corta; las lecturas del catálogo no bloquean filas.
- **[Cancelación fuera de plazo]** → Validar `fecha_actual <= fecha_limite_inscripcion` antes de actualizar.
- **[Inscripción a eventos inexistentes o inactivos]** → Rechazar con 404 o 409 según corresponda y validar el estado del evento.
- **[Estado de cupos desactualizado en el cliente]** → Recalcular tras cada operación y exponer el conteo calculado en `GET /api/eventos`.

## Migration Plan

No hay cambios de esquema: las tablas, restricciones e índices necesarios ya existen. El despliegue consiste en publicar las nuevas rutas y la interfaz; la reversión es deshabilitar los endpoints sin afectar los datos previos. Las inscripciones existentes (`confirmada`, `cancelada`) siguen siendo válidas.
