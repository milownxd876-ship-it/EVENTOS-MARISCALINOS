CREATE TABLE usuario (
    id_usuario        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_ie             integer NOT NULL
                      REFERENCES institucion_educativa(id_ie)
                      ON UPDATE CASCADE ON DELETE RESTRICT,
    id_rol            integer NOT NULL
                      REFERENCES rol(id_rol)
                      ON UPDATE CASCADE ON DELETE RESTRICT,
    nombres           varchar(100) NOT NULL,
    apellidos         varchar(100) NOT NULL,
    correo            varchar(150) NOT NULL UNIQUE,
    contrasena_hash   varchar(255) NOT NULL,
    grado_seccion     varchar(20),
    acepta_privacidad boolean NOT NULL DEFAULT false,
    fecha_registro    timestamptz NOT NULL DEFAULT now()
);
