# Spec Delta

## Purpose

Permitir que los estudiantes reserven, consulten y cancelen su cupo en eventos escolares, manteniendo un conteo de vacantes exacto y sin sobreventa.

## ADDED Requirements

### Requirement: RF-011 Inscripción con control de cupo disponible
El sistema DEBE (MUST) permitir que un estudiante autenticado se inscriba a un evento activo cuando existan cupos disponibles, registrando la inscripción con estado `confirmada` y actualizando el conteo de vacantes de inmediato.

#### Scenario: Inscripción exitosa con cupo disponible
- **WHEN** un estudiante autenticado presiona "Inscribirme" en un evento activo cuya fecha límite no ha vencido y que tiene cupo disponible
- **THEN** el sistema registra la inscripción como `confirmada` y muestra un cupo menos disponible

#### Scenario: Prevención de inscripción duplicada
- **WHEN** un estudiante que ya tiene una inscripción `confirmada` al mismo evento intenta inscribirse otra vez
- **THEN** el sistema rechaza la operación e informa que ya está inscrito

---

### Requirement: RF-011 Bloqueo automático al agotar el cupo
El sistema DEBE (MUST) impedir nuevas inscripciones cuando la cantidad de inscripciones confirmadas alcance el `cupo_maximo`, incluso ante solicitudes simultáneas, y mostrar el estado "Sin cupos".

#### Scenario: Dos solicitudes simultáneas al último cupo
- **WHEN** dos estudiantes solicitan al mismo tiempo la última vacante de un evento
- **THEN** el sistema confirma solo una inscripción y rechaza la otra con el mensaje "Sin cupos"

#### Scenario: Evento con cupo lleno en el catálogo
- **WHEN** un estudiante abre un evento cuyas inscripciones confirmadas igualan el cupo máximo
- **THEN** el sistema deshabilita el botón de inscripción y muestra la ocupación al 100%

---

### Requirement: RF-003 Bloqueo de inscripción después de la fecha límite
El sistema DEBE (MUST) impedir inscripciones cuando la fecha límite de inscripción del evento ya venció o es igual al momento actual, mostrando el mensaje "Inscripción cerrada".

#### Scenario: Intento de inscripción extemporánea
- **WHEN** un estudiante intenta inscribirse a un evento cuya fecha límite de inscripción ya pasó
- **THEN** el sistema rechaza la inscripción y muestra el mensaje "Inscripción cerrada"

---

### Requirement: RF-007 Cancelación de inscripción con liberación de cupo
El sistema DEBE (MUST) permitir que un estudiante cancele su inscripción antes de la fecha límite, cambiando su estado a `cancelada`, registrando la fecha de cancelación y liberando la vacante de inmediato.

#### Scenario: Cancelación previa a la fecha límite
- **WHEN** un estudiante inscrito presiona "Cancelar inscripción" antes de que venza la fecha límite
- **THEN** el sistema marca la inscripción como `cancelada` y el cupo vuelve a estar disponible para otros estudiantes

#### Scenario: Cancelación fuera de plazo
- **WHEN** un estudiante intenta cancelar su inscripción después de la fecha límite
- **THEN** el sistema rechaza la cancelación e informa que el plazo venció

---

### Requirement: RF-011 Visualización de cupos ocupados y disponibles
El sistema DEBE (MUST) mostrar en la ficha de cada evento el número de cupos ocupados, el cupo máximo y los disponibles, calculados como `cupo_maximo - inscripciones confirmadas`, junto con una barra de ocupación proporcional.

#### Scenario: Consulta de ocupación del evento
- **WHEN** un usuario abre la ficha o tarjeta de un evento
- **THEN** el sistema muestra "ocupados/cupo máximo", las vacantes disponibles y la barra de ocupación con su porcentaje
