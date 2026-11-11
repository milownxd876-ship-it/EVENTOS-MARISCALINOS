CREATE TABLE inscripcion (
    id_inscripcion      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario          integer NOT NULL
                        REFERENCES usuario(id_usuario)
                        ON UPDATE CASCADE ON DELETE RESTRICT,
    id_evento           integer NOT NULL
                        REFERENCES evento(id_evento)
                        ON UPDATE CASCADE ON DELETE CASCADE,
    fecha_inscripcion   timestamptz NOT NULL DEFAULT now(),
    fecha_cancelacion   timestamptz,
    estado              varchar(20) NOT NULL DEFAULT 'confirmada'
                        CHECK (estado IN ('confirmada', 'cancelada', 'finalizada')),
    CHECK (fecha_cancelacion IS NULL OR fecha_cancelacion >= fecha_inscripcion)
);

CREATE UNIQUE INDEX uq_inscripcion_confirmada
    ON inscripcion (id_usuario, id_evento)
    WHERE estado = 'confirmada';

CREATE TABLE constancia (
    id_constancia        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_inscripcion       integer NOT NULL UNIQUE
                         REFERENCES inscripcion(id_inscripcion)
                         ON UPDATE CASCADE ON DELETE CASCADE,
    codigo_verificacion  varchar(30) NOT NULL UNIQUE,
    url_pdf              varchar(500),
    fecha_emision        timestamptz NOT NULL DEFAULT now()
);
