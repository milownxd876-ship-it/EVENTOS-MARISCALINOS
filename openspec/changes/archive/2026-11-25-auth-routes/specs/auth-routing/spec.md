# Spec: auth-routing

## Purpose

Proveer la definición y el mapeo de rutas RESTful públicas para los flujos de autenticación del sistema mediante Express Router, respetando la separación de capas arquitectónicas.

## ADDED Requirements

### Requirement: Enrutamiento del endpoint de registro (POST /register)
El enrutador MUST mapear las peticiones HTTP `POST /register` directamente hacia la función controladora `register`. DEBE (MUST) ser accesible de manera pública sin exigir autenticación previa, exponiéndose bajo el prefijo `/api/v1/auth/register`.

#### Scenario: Enrutamiento exitoso de solicitud de registro
- **WHEN** se envía una petición HTTP `POST` a `/register` en el enrutador de autenticación.
- **THEN** el router delega el procesamiento de la solicitud al método `register` del controlador de autenticación.

### Requirement: Enrutamiento del endpoint de inicio de sesión (POST /login)
El enrutador MUST mapear las peticiones HTTP `POST /login` directamente hacia la función controladora `login`. DEBE (MUST) ser accesible de manera pública sin exigir autenticación previa, exponiéndose bajo el prefijo `/api/v1/auth/login`.

#### Scenario: Enrutamiento exitoso de solicitud de inicio de sesión
- **WHEN** se envía una petición HTTP `POST` a `/login` en el enrutador de autenticación.
- **THEN** el router delega el procesamiento de la solicitud al método `login` del controlador de autenticación.
