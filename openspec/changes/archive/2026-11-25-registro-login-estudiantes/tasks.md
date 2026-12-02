# Tasks

## 1. Backend: Robustez de validación y normalización en autenticación

- [x] 1.1 Asegurar la normalización estricta de correos electrónicos (`.trim().toLowerCase()`) y mensajes de error descriptivos en `server/routes/auth.js`, y verificar que devuelva mensajes claros ante credenciales inválidas
- [x] 1.2 Implementar pruebas automatizadas en `tests/auth-registro.test.js` cubriendo login de estudiante, login fallido con mensaje descriptivo, registro institucional y registro de estudiante externo en evento abierto, y verificar con `node --test tests/auth-registro.test.js`

## 2. Frontend: Formulario adaptativo de registro de cuentas nuevas

- [x] 2.1 Actualizar la vista de registro en `client/src/App.jsx` para detectar en tiempo real si el correo es institucional (`@mariscal.edu.pe`) o externo, desplegando grado/sección para alumnos del colegio o selector de eventos abiertos y nombre de IE para alumnos externos, y verificar que los campos se alternen dinámicamente
- [x] 2.2 Añadir bloque de alertas de error en línea dentro de la tarjeta de registro para campos requeridos, contraseña mínima de 6 caracteres y correos duplicados, y verificar su presentación visual
- [x] 2.3 Probar la creación interactiva de una nueva cuenta de estudiante en el formulario y verificar que inicie sesión y almacene el token correctamente

## 3. Frontend: Experiencia de inicio de sesión e indicador de perfil de estudiante

- [x] 3.1 Integrar mensajes de error en línea en la vista de login de `client/src/App.jsx` y añadir botones pills de acceso rápido con credenciales demo (`Estudiante`, `Administrador`), y verificar el autocompletado con un clic
- [x] 3.2 Añadir una insignia visible de rol ("Estudiante" o "Administrador") en la barra de navegación superior junto al nombre del usuario, y verificar que se aprecie claramente la sesión activa
- [x] 3.3 Realizar prueba de integración end-to-end verificando el flujo completo de login con estudiante, visualización del catálogo e inscripción a un evento escolar

## Workflow follow-up

- Ejecutar la suite completa de pruebas del proyecto (`npm test`) para verificar que no haya regresiones en los endpoints existentes.
- Validar la conformidad del cambio con `openspec validate registro-login-estudiantes --strict`.

