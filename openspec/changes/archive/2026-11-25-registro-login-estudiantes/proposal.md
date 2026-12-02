# Proposal

## Why

Durante las pruebas en entorno local y de usuario, se identificaron dos dificultades clave en el acceso escolar:
1. El inicio de sesión de estudiantes carece de retroalimentación visual inmediata en el formulario, botones de acceso rápido con credenciales de prueba o indicación explícita del rol activo, lo que provoca confusión sobre si el estudiante ha iniciado sesión correctamente.
2. El formulario de registro de nueva cuenta falla o rechaza el registro con error 403 cuando un estudiante intenta registrarse con un correo externo o personal, debido a que la interfaz no solicita el nombre de su colegio ni permite vincularlo a un evento escolar abierto a otras instituciones.

Resolver estos dos puntos de fricción es prioritario para garantizar que cualquier estudiante mariscalino o alumno externo invitado pueda crear su cuenta e ingresar al catálogo sin bloqueos.

## What Changes

- **Mejora del formulario de inicio de sesión:**
  - Mensajes de error en línea dentro del formulario (ej. "Contraseña incorrecta o usuario no registrado") en lugar de depender únicamente de notificaciones toast temporales.
  - Botones de ayuda o autocompletado con cuentas de demostración escolar (`Estudiante: estudiante@mariscal.edu.pe`, `Admin: admin@mariscal.edu.pe`) para facilitar la verificación inmediata.
  - Indicador prominente de sesión activa en la cabecera mostrando el rol ("Estudiante"), grado y sección (`5.° A`), y acceso directo a "Mis Inscripciones".
- **Corrección y robustez del registro de cuentas nuevas:**
  - Formulario adaptativo que detecta automáticamente si el correo es institucional (`@mariscal.edu.pe`) o externo (`@gmail.com`, `@colegio-vecino.edu.pe`, etc.).
  - Para correos institucionales: asigna automáticamente el Colegio Mariscal Cáceres y solicita grado y sección escolar.
  - Para correos externos: despliega dinámicamente un selector de eventos abiertos disponibles y un campo para escribir el nombre de su Institución Educativa de origen, enviando `id_evento` e `institucion` al backend para evitar el error 403.
  - Validación de contraseña con confirmación de clave y longitud mínima en cliente.

## Capabilities

### New Capabilities

*(Ninguna; se perfecciona la capacidad existente de autenticación escolar).*

### Modified Capabilities

- `eventos-escolares`: Se actualiza el requisito **RF-001 (Registro e inicio de sesión de estudiantes)** para incluir validación adaptativa de correo institucional/externo en el registro, selector de eventos abiertos para estudiantes externos y retroalimentación contextual en el inicio de sesión.

## Impact

- **Frontend:** Actualización de las vistas `login` y `registro` en `client/src/App.jsx` con formulario adaptativo y feedback visual.
- **Backend:** Validación robusta en `server/routes/auth.js` garantizando mensajes de error claros y consistencia en el registro de usuarios institucionales y externos.
- **Pruebas:** Incorporación de pruebas de integración para el registro externo con evento abierto y login institucional con verificación de errores.

