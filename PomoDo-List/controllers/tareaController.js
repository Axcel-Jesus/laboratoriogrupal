const db = require('../db');

// 1. Obtener todas las tareas del usuario logueado
exports.getTareas = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT t.*,
                    COUNT(sp.id) FILTER (WHERE sp.tipo = 'trabajo' AND sp.completada = TRUE)::INTEGER AS pomodoros_completados
             FROM tareas t
             LEFT JOIN sesiones_pomodoro sp ON sp.tarea_id = t.id
             WHERE t.usuario_id = $1
             GROUP BY t.id
             ORDER BY t.id DESC`,
            [req.session.userId]
        );
        res.status(200).json(result.rows);
    } catch (error) {
        console.error("Error al obtener:", error);
        res.status(500).json({ error: 'Error al obtener tareas' });
    }
};

// 2. Crear una nueva tarea
exports.createTarea = async (req, res) => {
    try {
        const { titulo, descripcion, curso, meta, fecha_limite } = req.body;
        const pomodorosObjetivo = Number(req.body.pomodoros_objetivo);
        const duracionPomodoro = Number(req.body.duracion_pomodoro);
        const validationError = validarCamposTarea({ titulo, descripcion, curso, meta, fecha_limite });
        if (validationError) return res.status(400).json({ message: validationError });
        if (!Number.isInteger(pomodorosObjetivo) || pomodorosObjetivo < 1 || pomodorosObjetivo > 100) {
            return res.status(400).json({ message: 'La cantidad de pomodoros debe estar entre 1 y 100' });
        }
        if (!Number.isInteger(duracionPomodoro) || duracionPomodoro < 1 || duracionPomodoro > 120) {
            return res.status(400).json({ message: 'La duración del pomodoro debe estar entre 1 y 120 minutos' });
        }

        const result = await db.query(
            `INSERT INTO tareas (usuario_id, titulo, descripcion, curso, meta, fecha_limite,
                                 pomodoros_objetivo, duracion_pomodoro)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [
                req.session.userId,
                titulo.trim(),
                descripcion ? descripcion.trim() : '',
                curso ? curso.trim() : '',
                meta ? meta.trim() : '',
                fecha_limite || null,
                pomodorosObjetivo,
                duracionPomodoro
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Error al crear:", error);
        res.status(500).json({ error: 'Error al crear tarea' });
    }
};

// 3. Actualizar título, descripción y/o estado
exports.updateTarea = async (req, res) => {
    try {
        const { id } = req.params;
        if (!/^\d+$/.test(id)) return res.status(400).json({ message: 'ID de tarea inválido' });

        const { titulo, descripcion, completada, curso, meta, fecha_limite } = req.body;
        const validationError = validarCamposTarea({ titulo, descripcion, curso, meta, fecha_limite }, true);
        if (validationError) return res.status(400).json({ message: validationError });
        if (completada !== undefined && typeof completada !== 'boolean') return res.status(400).json({ message: 'completada debe ser true o false' });

        const actual = await db.query(
            'SELECT titulo, descripcion, completada, curso, meta, fecha_limite FROM tareas WHERE id = $1 AND usuario_id = $2',
            [id, req.session.userId]
        );
        if (actual.rows.length === 0) return res.status(404).json({ message: 'Tarea no encontrada' });

        const nuevoTitulo = titulo !== undefined ? titulo.trim() : actual.rows[0].titulo;
        const nuevaDescripcion = descripcion !== undefined ? (descripcion || '').trim() : actual.rows[0].descripcion;
        const nuevoEstado = completada !== undefined ? completada : actual.rows[0].completada;
        const nuevoCurso = curso !== undefined ? (curso || '').trim() : actual.rows[0].curso;
        const nuevaMeta = meta !== undefined ? (meta || '').trim() : actual.rows[0].meta;
        const nuevaFechaLimite = fecha_limite !== undefined ? fecha_limite || null : actual.rows[0].fecha_limite;

        const result = await db.query(
            `UPDATE tareas
             SET titulo = $1, descripcion = $2, completada = $3, curso = $4, meta = $5,
                 fecha_limite = $6,
                 completado_en = CASE
                     WHEN $3 = TRUE AND completada = FALSE THEN CURRENT_TIMESTAMP
                     WHEN $3 = FALSE THEN NULL
                     ELSE completado_en
                 END
             WHERE id = $7 AND usuario_id = $8 RETURNING *`,
            [nuevoTitulo, nuevaDescripcion, nuevoEstado, nuevoCurso, nuevaMeta, nuevaFechaLimite, id, req.session.userId]
        );
        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error('Error al actualizar:', error);
        res.status(500).json({ error: 'Error al actualizar tarea' });
    }
};

// 4. Eliminar tarea
exports.deleteTarea = async (req, res) => {
    try {
        const { id } = req.params;
        if (!/^\d+$/.test(id)) return res.status(400).json({ message: 'ID de tarea inválido' });
        const result = await db.query(
            'DELETE FROM tareas WHERE id = $1 AND usuario_id = $2 RETURNING *',
            [id, req.session.userId]
        );
        
        if (result.rows.length === 0) return res.status(404).json({ message: 'Tarea no encontrada' });
        res.status(200).json({ message: 'Tarea eliminada' });
    } catch (error) {
        console.error("Error al eliminar:", error);
        res.status(500).json({ error: 'Error al eliminar tarea' });
    }
};

// 5. Obtener estadísticas para el Dashboard (NUEVA FUNCIÓN)
exports.getEstadisticas = async (req, res) => {
    try {
        // Total de tareas
        const totalRes = await db.query('SELECT COUNT(*) FROM tareas WHERE usuario_id = $1', [req.session.userId]);
        // Tareas completadas
        const completadasRes = await db.query('SELECT COUNT(*) FROM tareas WHERE usuario_id = $1 AND completada = true', [req.session.userId]);
        
        const pomodorosRes = await db.query(
            `SELECT COUNT(*) FILTER (WHERE completada = TRUE) AS cantidad,
                    COALESCE(SUM(duracion_minutos), 0) AS minutos
             FROM sesiones_pomodoro
             WHERE usuario_id = $1 AND tipo = 'trabajo'`,
            [req.session.userId]
        );
        const porDiaRes = await db.query(`
            SELECT TO_CHAR(dias.fecha::date, 'YYYY-MM-DD') AS fecha,
                   TO_CHAR(dias.fecha::date, 'DD/MM') AS dia,
                   COALESCE(SUM(sp.duracion_minutos), 0)::INTEGER AS minutos
            FROM generate_series(
                CURRENT_DATE - INTERVAL '6 days',
                CURRENT_DATE,
                INTERVAL '1 day'
            ) AS dias(fecha)
            LEFT JOIN sesiones_pomodoro sp
              ON sp.usuario_id = $1
             AND sp.tipo = 'trabajo'
             AND sp.completado_en >= dias.fecha
             AND sp.completado_en < dias.fecha + INTERVAL '1 day'
            GROUP BY dias.fecha::date
            ORDER BY dias.fecha::date ASC
        `, [req.session.userId]);
        const fechasRes = await db.query(
            `SELECT DISTINCT TO_CHAR(completado_en::date, 'YYYY-MM-DD') AS dia
             FROM sesiones_pomodoro
             WHERE usuario_id = $1 AND tipo = 'trabajo'
             ORDER BY dia DESC`,
            [req.session.userId]
        );
        const diasTrabajo = new Set(fechasRes.rows.map((row) => row.dia));
        const hoy = new Date();
        hoy.setUTCHours(0, 0, 0, 0);
        const hoyKey = hoy.toISOString().slice(0, 10);
        const ayer = new Date(hoy);
        ayer.setUTCDate(ayer.getUTCDate() - 1);
        const primerDia = diasTrabajo.has(hoyKey) ? hoy : ayer;
        let racha = 0;
        for (let fecha = new Date(primerDia); diasTrabajo.has(fecha.toISOString().slice(0, 10)); fecha.setUTCDate(fecha.getUTCDate() - 1)) {
            racha++;
        }

        res.status(200).json({
            total: parseInt(totalRes.rows[0].count),
            completadas: parseInt(completadasRes.rows[0].count),
            pomodoros: parseInt(pomodorosRes.rows[0].cantidad),
            horasTotales: (Number(pomodorosRes.rows[0].minutos) / 60).toFixed(1),
            racha,
            porDia: porDiaRes.rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
};

exports.getActividad = async (req, res) => {
    const vista = req.query.vista === undefined ? 'dias' : req.query.vista;
    const desplazamiento = req.query.desplazamiento === undefined ? '0' : req.query.desplazamiento;
    if (!['dias', 'meses'].includes(vista)) {
        return res.status(400).json({ error: 'vista debe ser dias o meses' });
    }
    if (!/^\d+$/.test(desplazamiento) || Number(desplazamiento) > 1200) {
        return res.status(400).json({ error: 'desplazamiento debe ser un entero entre 0 y 1200' });
    }

    try {
        const consulta = vista === 'dias'
            ? `
                SELECT TO_CHAR(periodo.fecha::date, 'YYYY-MM-DD') AS fecha,
                       TO_CHAR(periodo.fecha::date, 'DD/MM') AS dia,
                       COALESCE(SUM(sp.duracion_minutos), 0)::INTEGER AS minutos
                FROM generate_series(
                    CURRENT_DATE - (($2::INTEGER * 7 + 6) * INTERVAL '1 day'),
                    CURRENT_DATE - ($2::INTEGER * 7 * INTERVAL '1 day'),
                    INTERVAL '1 day'
                ) AS periodo(fecha)
                LEFT JOIN sesiones_pomodoro sp
                  ON sp.usuario_id = $1
                 AND sp.tipo = 'trabajo'
                 AND sp.completado_en >= periodo.fecha
                 AND sp.completado_en < periodo.fecha + INTERVAL '1 day'
                GROUP BY periodo.fecha::date
                ORDER BY periodo.fecha::date ASC
            `
            : `
                SELECT TO_CHAR(periodo.fecha::date, 'YYYY-MM') AS fecha,
                       TO_CHAR(periodo.fecha::date, 'MM/YYYY') AS dia,
                       COALESCE(SUM(sp.duracion_minutos), 0)::INTEGER AS minutos
                FROM generate_series(
                    DATE_TRUNC('month', CURRENT_DATE)::date - (($2::INTEGER * 12 + 11) * INTERVAL '1 month'),
                    DATE_TRUNC('month', CURRENT_DATE)::date - ($2::INTEGER * 12 * INTERVAL '1 month'),
                    INTERVAL '1 month'
                ) AS periodo(fecha)
                LEFT JOIN sesiones_pomodoro sp
                  ON sp.usuario_id = $1
                 AND sp.tipo = 'trabajo'
                 AND sp.completado_en >= periodo.fecha
                 AND sp.completado_en < periodo.fecha + INTERVAL '1 month'
                GROUP BY periodo.fecha::date
                ORDER BY periodo.fecha::date ASC
            `;
        const resultado = await db.query(consulta, [req.session.userId, Number(desplazamiento)]);
        res.status(200).json({ vista, desplazamiento: Number(desplazamiento), datos: resultado.rows });
    } catch (error) {
        console.error('Error al obtener la actividad de enfoque:', error);
        res.status(500).json({ error: 'Error al obtener la actividad de enfoque' });
    }
};

function validarCamposTarea(campos, parcial = false) {
    const reglas = [
        ['titulo', 'El título', 120, true],
        ['descripcion', 'La descripción', 1000, false],
        ['curso', 'El curso o proyecto', 120, false],
        ['meta', 'La meta', 255, false]
    ];

    for (const [campo, etiqueta, maximo, requerido] of reglas) {
        const valor = campos[campo];
        if (valor === undefined && parcial) continue;
        if (campo === 'titulo' && (typeof valor !== 'string' || !valor.trim())) return `${etiqueta} es obligatorio`;
        if (valor !== undefined && valor !== null && typeof valor !== 'string') return `${etiqueta} debe ser texto`;
        if (typeof valor === 'string' && valor.trim().length > maximo) return `${etiqueta} no puede superar ${maximo} caracteres`;
        if (requerido && !parcial && typeof valor !== 'string') return `${etiqueta} es obligatorio`;
    }

    if (campos.fecha_limite !== undefined && campos.fecha_limite !== null && campos.fecha_limite !== '') {
        if (typeof campos.fecha_limite !== 'string') return 'La fecha límite no es válida';
        const fecha = new Date(campos.fecha_limite);
        if (Number.isNaN(fecha.getTime())) return 'La fecha límite no es válida';
    }
    return null;
}
