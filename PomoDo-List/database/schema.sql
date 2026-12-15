CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    nombres VARCHAR(100) NOT NULL DEFAULT '',
    apellidos VARCHAR(100) NOT NULL DEFAULT '',
    alias VARCHAR(30),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS nombres VARCHAR(100) NOT NULL DEFAULT '';
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS apellidos VARCHAR(100) NOT NULL DEFAULT '';
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS alias VARCHAR(30);
UPDATE usuarios
SET alias = COALESCE(
    NULLIF(LEFT(REGEXP_REPLACE(LOWER(SPLIT_PART(email, '@', 1)), '[^a-z0-9_-]', '', 'g'), 18), ''),
    'usuario'
) || '_' || id::TEXT
WHERE alias IS NULL OR BTRIM(alias) = '';
ALTER TABLE usuarios ALTER COLUMN alias SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_usuarios_alias_unique ON usuarios(alias);

CREATE TABLE IF NOT EXISTS tareas (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo VARCHAR(120) NOT NULL,
    descripcion TEXT,
    completada BOOLEAN DEFAULT FALSE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE tareas ADD COLUMN IF NOT EXISTS curso VARCHAR(120) NOT NULL DEFAULT '';
ALTER TABLE tareas ADD COLUMN IF NOT EXISTS meta VARCHAR(255) NOT NULL DEFAULT '';
ALTER TABLE tareas ADD COLUMN IF NOT EXISTS fecha_limite TIMESTAMP;
ALTER TABLE tareas ADD COLUMN IF NOT EXISTS completado_en TIMESTAMP;
ALTER TABLE tareas ADD COLUMN IF NOT EXISTS pomodoros_objetivo INTEGER NOT NULL DEFAULT 1;
ALTER TABLE tareas ADD COLUMN IF NOT EXISTS duracion_pomodoro INTEGER NOT NULL DEFAULT 25;

CREATE TABLE IF NOT EXISTS sesiones_pomodoro (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tarea_id INTEGER REFERENCES tareas(id) ON DELETE SET NULL,
    duracion_minutos INTEGER NOT NULL DEFAULT 25,
    tipo VARCHAR(20) NOT NULL DEFAULT 'trabajo',
    completado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE sesiones_pomodoro ADD COLUMN IF NOT EXISTS duracion_minutos INTEGER NOT NULL DEFAULT 25;
ALTER TABLE sesiones_pomodoro ADD COLUMN IF NOT EXISTS tipo VARCHAR(20) NOT NULL DEFAULT 'trabajo';
ALTER TABLE sesiones_pomodoro ADD COLUMN IF NOT EXISTS completada BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_tareas_usuario_id ON tareas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario_id ON sesiones_pomodoro(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_tarea_id ON sesiones_pomodoro(tarea_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_tipo_completado_en ON sesiones_pomodoro(tipo, completado_en);
CREATE INDEX IF NOT EXISTS idx_sesiones_tarea_completada ON sesiones_pomodoro(tarea_id, tipo, completada);
