# Spec Delta

## Purpose

Define el comportamiento operativo del servidor web Express para inicializar la base de datos relacional SQLite3, servir recursos estáticos y enrutar peticiones hacia la API REST v1 con manejo centralizado de errores.

## ADDED Requirements

### Requirement: Inicialización de Entorno y Base de Datos
El servidor Express DEBE (SHALL) cargar las variables de configuración del entorno y ejecutar la inicialización de la base de datos SQLite3 con llaves foráneas activadas antes de atender peticiones HTTP.

#### Scenario: Arranque ordenado con base de datos lista
- **WHEN** se ejecuta el archivo principal `app.js` en el entorno escolar
- **THEN** la base de datos SQLite3 queda verificada con integridad referencial activa y el servidor inicia su escucha en el puerto configurado

### Requirement: Configuración de Middlewares y Archivos Estáticos
El servidor DEBE (SHALL) configurar CORS, soporte de decodificación JSON y URL-encoded, y servir directamente los archivos web estáticos del frontend alojados en el directorio `public/`.

#### Scenario: Solicitud de recursos estáticos del frontend
- **WHEN** un navegador solicita un archivo HTML, CSS o JS estático existente en el directorio `public/`
- **THEN** el servidor responde con el archivo correspondiente y código de estado 200 OK

### Requirement: Enrutamiento Modular Versionado de la API REST
El servidor DEBE (SHALL) montar los enrutadores de la aplicación bajo los prefijos versionados `/api/v1/auth`, `/api/v1/users` y `/api/v1/posts`.

#### Scenario: Despacho de peticiones hacia rutas versionadas
- **WHEN** un cliente HTTP envía una solicitud dirigida a un endpoint bajo el prefijo `/api/v1/...`
- **THEN** la petición es transferida al enrutador modular correspondiente (autenticación, usuarios o publicaciones)

### Requirement: Manejo Centralizado de Errores y Rutas Inexistentes
El servidor DEBE (SHALL) interceptar rutas no existentes bajo `/api/*` retornando error 404, y procesar cualquier excepción a través de un middleware global que garantice respuestas JSON uniformes.

#### Scenario: Petición a ruta de API no registrada
- **WHEN** un cliente realiza una petición HTTP a una ruta no registrada que inicia con `/api/`
- **THEN** el servidor responde con código 404 Not Found y una estructura JSON `{ "status": "error", "message": "Ruta no encontrada" }`

#### Scenario: Captura homogénea de excepciones en la aplicación
- **WHEN** se lanza un error operacional (`AppError`) o un fallo no previsto durante la atención de una petición
- **THEN** el middleware global intercepta el error y responde con el código de estado correspondiente y cuerpo JSON estructurado con `status: "error"`
