# Proposal

## Why

Los estudiantes necesitan reservar su cupo de forma segura y sin sobreventa, y hoy la coordinación manual provoca cupos mal asignados y cancelaciones mal gestionadas. El MVP ya cuenta con base de datos, autenticación con roles y gestión administrativa de eventos; el siguiente paso es habilitar la inscripción y el control de cupos en tiempo real.

## What Changes

- Inscripción de un estudiante autenticado a un evento activo, dentro de una transacción con bloqueo de fila (`SELECT ... FOR UPDATE`) que evita sobreventa.
- Cálculo y visualización de cupos disponibles y ocupados en tiempo real (`cupo_maximo - inscripciones confirmadas`).
- Bloqueo automático de la inscripción cuando se agota el cupo ("Sin cupos") o cuando vence la fecha límite ("Inscripción cerrada").
- Cancelación voluntaria antes de la fecha límite, con liberación inmediata del cupo.
- Prevención de inscripciones duplicadas confirmadas para el mismo estudiante y evento.
- Interfaz mínima: botón de inscribirse/cancelar y barra visual de ocupación en la ficha del evento.
- API prevista: `POST /api/eventos/:id/inscripciones`, `DELETE /api/inscripciones/:id` y `GET /api/mis-inscripciones`.

### Fuera de alcance
- Constancia descargable e historial extendido en perfil (sección 6 del MVP).
- Notificaciones en plataforma (RF-005) y reportes o exportaciones (RF-006, RF-012).

## Capabilities

### New Capabilities
- `eventos-escolares`: inscripción, control de cupos en tiempo real y cancelación con liberación de vacante para eventos escolares.

### Modified Capabilities
- *(Ninguna; la spec principal del proyecto aún no existe en `openspec/specs/`, por lo que este cambio aporta su delta sobre la misma capacidad `eventos-escolares`.)*

## Impact

- **Backend:** nuevas rutas de inscripción y cancelación sobre Express; uso de transacciones con el pool `pg` ya configurado.
- **Base de datos:** se reutilizan las tablas `evento` e `inscripcion` y el índice único parcial ya existentes; no se requieren migraciones nuevas.
- **Frontend:** el catálogo y la ficha de evento muestran estado de cupos y acciones de inscripción/cancelación según el usuario autenticado.
- **Dependencias:** ninguna nueva; se mantiene el stack actual (React, Node.js, PostgreSQL).
