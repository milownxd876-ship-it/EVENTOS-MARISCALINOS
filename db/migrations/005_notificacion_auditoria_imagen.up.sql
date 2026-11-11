CREATE TABLE imagen_evento (
    id_imagen   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_evento   integer NOT NULL
                REFERENCES evento(id_evento)
                ON UPDATE CASCADE ON DELETE CASCADE,
    url         varchar(500) NOT NULL,
    formato     varchar(10) CHECK (formato IS NULL OR formato IN ('JPG', 'PNG')),
    tamano_mb   numeric(5,2)
                CHECK (tamano_mb IS NULL OR (tamano_mb > 0 AND tamano_mb <= 5))
);

CREATE TABLE notificacion (
    id_notificacion  integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario       integer NOT NULL
                     REFERENCES usuario(id_usuario)
                     ON UPDATE CASCADE ON DELETE CASCADE,
    id_evento        integer
                     REFERENCES evento(id_evento)
                     ON UPDATE CASCADE ON DELETE SET NULL,
    tipo             varchar(30) NOT NULL
                     CHECK (tipo IN ('nuevo_evento', 'inscripcion_confirmada', 'cancelacion')),
    canal            varchar(20) NOT NULL DEFAULT 'plataforma'
                     CHECK (canal IN ('plataforma', 'correo')),
    mensaje          text NOT NULL,
    leida            boolean NOT NULL DEFAULT false,
    fecha_envio      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE log_auditoria (
    id_log            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario        integer NOT NULL
                      REFERENCES usuario(id_usuario)
                      ON UPDATE CASCADE ON DELETE RESTRICT,
    accion            varchar(50) NOT NULL,
    entidad_afectada  varchar(50) NOT NULL,
    id_entidad        integer NOT NULL,
    fecha_hora        timestamptz NOT NULL DEFAULT now()
);
