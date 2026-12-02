# Asistentes de Prueba — Eventos Mariscalinos

> ⚠️ **Solo para entorno de desarrollo.** Estas credenciales son exclusivas para pruebas locales. No usar en producción.

Para poblar la base de datos con estos asistentes, ejecuta:

```bash
npm run seed:asistentes
```

---

## Tabla de Credenciales

### Administradores

| Nombre | Correo | Contraseña | Rol | Permisos |
|--------|--------|------------|-----|----------|
| Director Mariscal | `director@mariscal.edu.pe` | `Director123!` | administrador | Gestión completa del sistema |
| Admin Mariscal *(seed original)* | `admin@mariscal.edu.pe` | `Admin123!` | administrador | Gestión completa del sistema |

### Docentes

| Nombre | Correo | Contraseña | Rol | Permisos |
|--------|--------|------------|-----|----------|
| García Rodríguez | `prof.garcia@mariscal.edu.pe` | `Docente123!` | docente | Crear eventos, ver nómina, exportar CSV |
| Muñoz Quispe | `prof.munoz@mariscal.edu.pe` | `Docente123!` | docente | Crear eventos, ver nómina, exportar CSV |
| Docente Mariscal *(seed original)* | `docente@mariscal.edu.pe` | `Docente123!` | docente | Crear eventos, ver nómina, exportar CSV |

### Estudiantes Institucionales (Mariscal Cáceres)

| Nombre | Correo | Contraseña | Grado | Notas |
|--------|--------|------------|-------|-------|
| Lucía Quispe | `lucia.quispe@mariscal.edu.pe` | `Lucia123!` | 4.° A | Nombre con tilde |
| José Mamani | `jose.mamani@mariscal.edu.pe` | `Jose123!` | 5.° B | Nombre con tilde |
| Ana Flores | `ana.flores@mariscal.edu.pe` | `Ana123!` | 3.° C | — |
| Carlos Ñaupas | `carlos.naupas@mariscal.edu.pe` | `Carlos123!` | 4.° B | Apellido con eñe |
| Estudiante Mariscal *(seed original)* | `estudiante@mariscal.edu.pe` | `Estudiante123!` | 5.° A | — |

### Estudiantes Externos

| Nombre | Correo | Contraseña | Institución | Notas |
|--------|--------|------------|-------------|-------|
| Sofía Vargas | `sofia.vargas@colegio-san-carlos.edu.pe` | `Sofia123!` | Colegio San Carlos | Solo eventos abiertos a otras IE |

---

## Casos de Uso para Pruebas Manuales

### Probar el panel de administración
1. Inicia sesión con `director@mariscal.edu.pe` / `Director123!`
2. Ve a **Administración** → crea un evento con afiche
3. Verifica que aparece en el catálogo

### Probar inscripción de estudiante
1. Inicia sesión con `lucia.quispe@mariscal.edu.pe` / `Lucia123!`
2. Busca un evento activo en el catálogo
3. Haz clic en **Inscribirme** → descarga la constancia

### Probar flujo del docente con exportación CSV
1. Inicia sesión con `prof.garcia@mariscal.edu.pe` / `Docente123!`
2. Crea un evento desde **Administración**
3. Ve a la lista de eventos → haz clic en **👥 Ver Inscritos**
4. Haz clic en **⬇ CSV** para descargar la asistencia

### Probar estudiante externo
1. Inicia sesión con `sofia.vargas@colegio-san-carlos.edu.pe` / `Sofia123!`
2. Solo podrá inscribirse en eventos marcados como **Abierto a otras IE**

---

## Eventos de Demostración

Para crear eventos de demostración preconfigurados, ejecuta:

```bash
npm run seed:demo
```

Esto crea 5 eventos en distintos estados: activo con cupos, agotado, inscripción cerrada, y finalizado.
