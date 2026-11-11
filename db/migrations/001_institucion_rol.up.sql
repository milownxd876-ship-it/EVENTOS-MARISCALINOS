CREATE TABLE institucion_educativa (
    id_ie            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre           varchar(150) NOT NULL,
    dominio_correo   varchar(120) NOT NULL UNIQUE,
    direccion        varchar(255)
);

CREATE TABLE rol (
    id_rol        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre        varchar(30) NOT NULL UNIQUE
                  CHECK (nombre IN ('estudiante', 'docente', 'administrador')),
    descripcion   varchar(255)
);
