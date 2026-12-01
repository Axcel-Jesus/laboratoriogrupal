const db = require('../db');

exports.getPomodoros = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT sp.id, sp.tarea_id, sp.duracion_minutos, sp.tipo, sp.completado_en,
                   t.titulo AS tarea_titulo
            FROM sesiones_pomodoro sp
            LEFT JOIN tareas t ON t.id = sp.tarea_id
            WHERE sp.usuario_id = $1
            ORDER BY sp.completado_en DESC
            LIMIT 100
        `, [req.session.userId]);
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Error al obtener Pomodoros:', error);
        res.status(500).json({ error: 'Error al obtener sesiones Pomodoro' });
    }
};

exports.createPomodoro = async (req, res) => {
    try {
        const tareaId = req.body.tarea_id === null || req.body.tarea_id === undefined ? null : Number(req.body.tarea_id);
        const duracionRecibida = req.body.duracion_minutos === undefined ? req.body.duracion : req.body.duracion_minutos;
        const duracion = duracionRecibida === undefined ? 25 : Number(duracionRecibida);
        const tipo = typeof req.body.tipo === 'string' ? req.body.tipo.trim().toLowerCase() : 'trabajo';

        if (tareaId !== null && (!Number.isInteger(tareaId) || tareaId <= 0)) return res.status(400).json({ error: 'tarea_id inválido' });
        if (!Number.isInteger(duracion) || duracion < 1 || duracion > 180) return res.status(400).json({ error: 'duracion_minutos debe estar entre 1 y 180' });
        if (!['trabajo', 'descanso'].includes(tipo)) return res.status(400).json({ error: 'tipo debe ser trabajo o descanso' });

        if (tareaId !== null) {
            const tarea = await db.query('SELECT id FROM tareas WHERE id = $1 AND usuario_id = $2', [tareaId, req.session.userId]);
            if (tarea.rows.length === 0) return res.status(404).json({ error: 'La tarea asociada no existe' });
        }

        const result = await db.query(`
            INSERT INTO sesiones_pomodoro (usuario_id, tarea_id, duracion_minutos, tipo)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [req.session.userId, tareaId, duracion, tipo]);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error al crear Pomodoro:', error);
        res.status(500).json({ error: 'Error al registrar la sesión Pomodoro' });
    }
};
