# Spec Delta

## MODIFIED Requirements

### Requirement: RF-001 Registro e inicio de sesión de estudiantes
El sistema DEBE (MUST) permitir que los estudiantes del Colegio Mariscal Cáceres inicien sesión con su cuenta institucional (`mariscal.edu.pe`) o se registren con su grado y sección. Asimismo, el sistema DEBE (MUST) permitir el registro e ingreso de estudiantes de otras instituciones educativas mediante un formulario adaptativo que solicita el evento abierto y su colegio de origen.

#### Scenario: Inicio de sesión con cuenta institucional
- **WHEN** un estudiante ingresa su correo institucional `@mariscal.edu.pe` y contraseña correcta en el formulario de login
- **THEN** el sistema inicia su sesión, muestra su perfil con grado y sección, exhibe la insignia de rol y le permite inscribirse a eventos del colegio

#### Scenario: Registro de estudiante externo en evento abierto
- **WHEN** un estudiante de otra institución educativa se registra en un evento marcado como abierto a otras IE ingresando el nombre de su colegio y seleccionando el evento
- **THEN** el sistema registra sus datos, asocia la institución educativa externa y le permite acceder a la inscripción de dicho evento específico

#### Scenario: Notificación clara ante error de credenciales en login
- **WHEN** un usuario ingresa una contraseña incorrecta o un correo no registrado en el formulario de inicio de sesión
- **THEN** el sistema mantiene visible el formulario de login, muestra un mensaje de error legible en pantalla indicando que las credenciales son inválidas y permite reintentar el ingreso de inmediato

#### Scenario: Registro directo de estudiante con correo institucional
- **WHEN** un nuevo estudiante se registra completando nombres, apellidos, correo `@mariscal.edu.pe`, contraseña y grado/sección
- **THEN** el sistema asocia automáticamente la cuenta a la Institución Educativa Mariscal Cáceres, crea el usuario con rol de estudiante e inicia su sesión automáticamente
