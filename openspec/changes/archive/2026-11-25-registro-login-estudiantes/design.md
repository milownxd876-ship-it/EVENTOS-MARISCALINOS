# Design

## Context

El sistema cuenta con un backend en Node.js/Express y una base de datos PostgreSQL 16 con las tablas `usuario`, `institucion_educativa`, `rol` y `evento`. La autenticación se realiza mediante tokens JWT firmados y contraseñas hasheadas con `bcryptjs`. Para la justificación y requerimientos detallados, consultar [proposal.md](proposal.md) y [spec.md](specs/eventos-escolares/spec.md).

## Goals / Non-Goals

**Goals:**
- Proporcionar retroalimentación visual clara y amigable en el formulario de inicio de sesión, con errores en pantalla e indicador visible del estado de autenticación.
- Añadir pills/botones de autocompletado rápido con las credenciales demo (`estudiante@mariscal.edu.pe` / `Estudiante123!`, etc.) para agilizar la verificación y pruebas.
- Transformar el formulario de registro de nueva cuenta en una interfaz adaptativa:
  - Detección automática en tiempo real de correos institucionales (`@mariscal.edu.pe`) vs correos externos o personales (`@gmail.com`, etc.).
  - Para usuarios institucionales: asignación automática de la institución del colegio y selector de Grado y Sección (`1.°` a `5.°` de secundaria).
  - Para alumnos externos: despliegue de campo para nombre de Institución Educativa y selector dinámico de eventos que admiten participantes de otras instituciones (`es_abierto_otras_ie: true`).
- Normalizar correos en minúsculas en cliente y servidor para evitar fallos por mayúsculas.

**Non-Goals:**
- No se implementa confirmación por correo electrónico vía SMTP real (las cuentas quedan activas inmediatamente al registrarse en el MVP).
- No se altera la estructura de tablas de la base de datos (el modelo relacional actual ya contempla `institucion_educativa`, `grado_seccion` y `es_abierto_otras_ie`).

## Decisions

### 1. Detección reactiva de tipo de estudiante en el formulario de registro
- **Decisión:** Evaluar en el estado de React si el valor ingresado en `correo` finaliza con `@mariscal.edu.pe`.
- **Razón:** Permite ajustar dinámicamente los campos requeridos en pantalla sin obligar al usuario a elegir manualmente entre pestañas complejas. Si es institucional, se solicita grado y sección escolar. Si es externo, se despliega la lista desplegable de eventos abiertos y el campo de nombre de colegio.
- **Alternativas consideradas:**
  - *Pestañas separadas "Soy de este colegio" / "Soy de otra IE":* Añade clics innecesarios y puede confundir al estudiante si ingresa su correo en la pestaña incorrecta.

### 2. Integración de alertas de error en línea dentro del formulario
- **Decisión:** Mostrar un bloque visual `<div className="alerta-error">` directamente en la tarjeta del formulario (además del toast global).
- **Razón:** Los toasts flotantes duran pocos segundos y pasan desapercibidos en pantallas grandes o cuando el usuario mantiene la mirada en los campos de entrada. Los errores en línea persisten hasta que el usuario corrige los datos.
- **Alternativas consideradas:**
  - *Solo mensajes `alert()` del navegador:* Mala experiencia de usuario e interrumpe el flujo de navegación.

### 3. Botones de acceso rápido para pruebas y demostración escolar
- **Decisión:** Incorporar botones compactos tipo "Pill" en el pie del login que rellenen automáticamente los campos con los usuarios demo (`Estudiante`, `Administrador`, `Docente`).
- **Razón:** Facilita la evaluación inmediata por parte de directivos, docentes o evaluadores sin necesidad de consultar documentación externa o recordar combinaciones de mayúsculas/minúsculas.

### 4. Normalización estricta de correo electrónico
- **Decisión:** Aplicar `.trim().toLowerCase()` en el evento `onChange`/`onSubmit` del frontend y antes de cualquier consulta en `server/routes/auth.js`.
- **Razón:** Los teclados móviles y autocompletadores de navegadores suelen capitalizar la primera letra (ej. `Estudiante@mariscal.edu.pe`), lo que provocaba inconsistencias con correos ya registrados.

## Risks / Trade-offs

- **[No existen eventos abiertos activos al momento de registrarse un alumno externo]** $\to$ *Mitigación:* Si la lista de eventos con `es_abierto_otras_ie: true` está vacía, el formulario muestra un aviso informativo indicando que actualmente no hay convocatorias escolares abiertas para colegios externos, invitándolo a consultar al administrador.
- **[Duplicidad de instituciones educativas externas con nombres similares]** $\to$ *Mitigación:* El backend mantiene la cláusula `ON CONFLICT (dominio_correo) DO UPDATE SET nombre = EXCLUDED.nombre` agrupando estudiantes por el dominio de su correo institucional externo.

## Migration Plan

No se requiere modificación de esquemas DDL ni migración de datos. Todos los cambios son en la capa de interfaz de usuario (`client/src/App.jsx`), estilos CSS complementarios (`client/src/styles.css`) y validaciones defensivas en `server/routes/auth.js`.

