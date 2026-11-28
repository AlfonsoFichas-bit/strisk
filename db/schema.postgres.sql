-- SIMTELE-RISK — Esquema relacional para PostgreSQL (Neon / estándar)

CREATE TABLE IF NOT EXISTS caso_estudio (
    id SERIAL PRIMARY KEY,
    nombre TEXT NOT NULL UNIQUE,
    modelo_version TEXT NOT NULL DEFAULT 'v2.0-s3'
);

CREATE TABLE IF NOT EXISTS escenario (
    id SERIAL PRIMARY KEY,
    caso_id INTEGER NOT NULL REFERENCES caso_estudio(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('NORMAL', 'ESTRES', 'MAL_CONDICIONADO')),
    parametros_json TEXT NOT NULL,
    fuente_datos TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS simulacion (
    id SERIAL PRIMARY KEY,
    escenario_id INTEGER NOT NULL REFERENCES escenario(id) ON DELETE CASCADE,
    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    usuario_equipo TEXT DEFAULT 'Estacion-Local',
    estado TEXT NOT NULL CHECK (estado IN ('COMPLETADA', 'CON_ADVERTENCIAS', 'FALLIDA'))
);

CREATE TABLE IF NOT EXISTS ejecucion_metodo (
    id SERIAL PRIMARY KEY,
    simulacion_id INTEGER NOT NULL REFERENCES simulacion(id) ON DELETE CASCADE,
    metodo TEXT NOT NULL,
    tolerancia DOUBLE PRECISION,
    paso DOUBLE PRECISION,
    max_iter INTEGER,
    convergio BOOLEAN NOT NULL,
    tiempo_ms DOUBLE PRECISION NOT NULL
);

CREATE TABLE IF NOT EXISTS iteracion_resultado (
    id SERIAL PRIMARY KEY,
    ejecucion_id INTEGER NOT NULL REFERENCES ejecucion_metodo(id) ON DELETE CASCADE,
    numero INTEGER NOT NULL,
    aproximacion_json TEXT NOT NULL,
    residual DOUBLE PRECISION,
    error_abs DOUBLE PRECISION,
    error_rel DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS resultado_resumen (
    id SERIAL PRIMARY KEY,
    ejecucion_id INTEGER NOT NULL UNIQUE REFERENCES ejecucion_metodo(id) ON DELETE CASCADE,
    referencia TEXT NOT NULL,
    valor_json TEXT NOT NULL,
    metrica_error_json TEXT NOT NULL,
    interpretacion TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_simulacion_fecha ON simulacion(fecha DESC);
CREATE INDEX IF NOT EXISTS idx_escenario_caso ON escenario(caso_id, tipo);

INSERT INTO caso_estudio (id, nombre, modelo_version) VALUES
(1, 'Detención de emergencia', 'v2.0-s3'),
(2, 'Deterioro mecánico', 'v2.0-s3'),
(3, 'Oscilaciones por viento', 'v2.0-s3'),
(4, 'Reconstrucción de sensores', 'v2.0-s3')
ON CONFLICT (id) DO NOTHING;

SELECT setval(
    pg_get_serial_sequence('caso_estudio', 'id'),
    COALESCE((SELECT MAX(id) FROM caso_estudio), 1)
);
