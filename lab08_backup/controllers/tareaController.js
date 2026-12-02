const db = require('../db');

// 1. Obtener todas las tareas
exports.getTareas = async (req, res) => {
    try {
        const result = await db.query(
            'SELECT * FROM tareas WHERE usuario_id = $1 ORDER BY id DESC',
            [req.session.userId]
        );
        res.status(200).json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener tareas' });
    }
};

// 2. Crear una nueva tarea con curso, meta y fecha
exports.createTarea = async (req, res) => {
    try {
        const { titulo, descripcion, curso, meta, fecha_limite } = req.body;
        if (!titulo) return res.status(400).json({ message: 'El título es obligatorio' });

        const result = await db.query(
            'INSERT INTO tareas (usuario_id, titulo, descripcion, curso, meta, fecha_limite) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [req.session.userId, titulo, descripcion || '', curso || '', meta || '', fecha_limite || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Error al crear tarea' });
    }
};

// 3. Actualizar tarea (guardamos la fecha de completado)
exports.updateTarea = async (req, res) => {
    try {
        const { id } = req.params;
        const { completada } = req.body;
        
        const query = completada 
            ? 'UPDATE tareas SET completada = $1, completado_en = CURRENT_TIMESTAMP WHERE id = $2 AND usuario_id = $3 RETURNING *'
            : 'UPDATE tareas SET completada = $1, completado_en = NULL WHERE id = $2 AND usuario_id = $3 RETURNING *';

        const result = await db.query(query, [completada, id, req.session.userId]);
        
        if (result.rows.length === 0) return res.status(404).json({ message: 'Tarea no encontrada' });
        res.status(200).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar tarea' });
    }
};

// 4. Eliminar tarea
exports.deleteTarea = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query(
            'DELETE FROM tareas WHERE id = $1 AND usuario_id = $2 RETURNING *',
            [id, req.session.userId]
        );
        if (result.rows.length === 0) return res.status(404).json({ message: 'Tarea no encontrada' });
        res.status(200).json({ message: 'Tarea eliminada' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar tarea' });
    }
};

// 5. Obtener estadísticas, horas totales y racha
exports.getEstadisticas = async (req, res) => {
    try {
        const userId = req.session.userId;
        
        const totalRes = await db.query('SELECT COUNT(*) FROM tareas WHERE usuario_id = $1', [userId]);
        const completadasRes = await db.query('SELECT COUNT(*) FROM tareas WHERE usuario_id = $1 AND completada = true', [userId]);
        
        // Horas totales acumuladas
        const horasRes = await db.query('SELECT SUM(duracion_minutos) as total FROM pomodoros WHERE usuario_id = $1', [userId]);
        const totalMinutos = horasRes.rows[0].total || 0;
        const horasTotales = (totalMinutos / 60).toFixed(1);

        // Cálculo de la racha (días consecutivos)
        const fechasRes = await db.query('SELECT DISTINCT DATE(completado_en) as dia FROM pomodoros WHERE usuario_id = $1 ORDER BY dia DESC', [userId]);
        let racha = 0;
        if (fechasRes.rows.length > 0) {
            let fechaActual = new Date();
            fechaActual.setHours(0,0,0,0);
            for (let i = 0; i < fechasRes.rows.length; i++) {
                let diaDB = new Date(fechasRes.rows[i].dia);
                diaDB.setHours(0,0,0,0);
                const diffDias = Math.floor((fechaActual - diaDB) / (1000 * 60 * 60 * 24));
                if (diffDias === racha) {
                    racha++;
                } else if (diffDias > racha) {
                    break;
                }
            }
        }

        // Datos para el gráfico de horas vs días
        const porDiaRes = await db.query(`
            SELECT TO_CHAR(completado_en, 'DD/MM') as dia, SUM(duracion_minutos) as minutos 
            FROM pomodoros 
            WHERE usuario_id = $1 
            GROUP BY dia ORDER BY MIN(completado_en) ASC LIMIT 7
        `, [userId]);

        res.status(200).json({
            total: parseInt(totalRes.rows[0].count),
            completadas: parseInt(completadasRes.rows[0].count),
            horasTotales: horasTotales,
            racha: racha,
            porDia: porDiaRes.rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
};
