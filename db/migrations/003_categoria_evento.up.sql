CREATE TABLE categoria (
    id_categoria   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre         varchar(50) NOT NULL UNIQUE,
    descripcion    varchar(255)
);

CREATE TABLE evento (
    id_evento                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_categoria              integer NOT NULL
                              REFERENCES categoria(id_categoria)
                              ON UPDATE CASCADE ON DELETE RESTRICT,
    id_creador                integer NOT NULL
                              REFERENCES usuario(id_usuario)
                              ON UPDATE CASCADE ON DELETE RESTRICT,
    id_ie                     integer NOT NULL
                              REFERENCES institucion_educativa(id_ie)
                              ON UPDATE CASCADE ON DELETE RESTRICT,
    titulo                    varchar(150) NOT NULL,
    descripcion               text NOT NULL,
    lugar                     varchar(150) NOT NULL,
    fecha_inicio              timestamptz NOT NULL,
    fecha_fin                 timestamptz,
    fecha_limite_inscripcion  timestamptz NOT NULL,
    cupo_maximo               integer NOT NULL CHECK (cupo_maximo > 0),
    es_abierto_otras_ie       boolean NOT NULL DEFAULT false,
    es_destacado              boolean NOT NULL DEFAULT false,
    estado                    varchar(20) NOT NULL DEFAULT 'activo'
                              CHECK (estado IN ('activo', 'cerrado', 'finalizado')),
    CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio),
    CHECK (fecha_limite_inscripcion <= fecha_inicio)
);
