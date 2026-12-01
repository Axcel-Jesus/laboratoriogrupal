const db = require('../db');

// 1. Obtener todas las tareas del usuario logueado
exports.getTareas = async (req, res) => {
    try {
        const result = await db.query(
            'SELECT * FROM tareas WHERE usuario_id = $1 ORDER BY id DESC',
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
        const { titulo, descripcion } = req.body;
        if (typeof titulo !== 'string' || !titulo.trim()) return res.status(400).json({ message: 'El título es obligatorio' });
        if (titulo.trim().length > 120) return res.status(400).json({ message: 'El título no puede superar 120 caracteres' });
        if (descripcion !== undefined && typeof descripcion !== 'string') return res.status(400).json({ message: 'La descripción debe ser texto' });
        if (descripcion !== undefined && descripcion.length > 1000) return res.status(400).json({ message: 'La descripción no puede superar 1000 caracteres' });

        const result = await db.query(
            'INSERT INTO tareas (usuario_id, titulo, descripcion) VALUES ($1, $2, $3) RETURNING *',
            [req.session.userId, titulo.trim(), descripcion ? descripcion.trim() : '']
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

        const { titulo, descripcion, completada } = req.body;
        if (titulo !== undefined) {
            if (typeof titulo !== 'string' || !titulo.trim()) return res.status(400).json({ message: 'El título es obligatorio' });
            if (titulo.trim().length > 120) return res.status(400).json({ message: 'El título no puede superar 120 caracteres' });
        }
        if (descripcion !== undefined && typeof descripcion !== 'string') return res.status(400).json({ message: 'La descripción debe ser texto' });
        if (descripcion !== undefined && descripcion.length > 1000) return res.status(400).json({ message: 'La descripción no puede superar 1000 caracteres' });
        if (completada !== undefined && typeof completada !== 'boolean') return res.status(400).json({ message: 'completada debe ser true o false' });

        const actual = await db.query('SELECT titulo, descripcion, completada FROM tareas WHERE id = $1 AND usuario_id = $2', [id, req.session.userId]);
        if (actual.rows.length === 0) return res.status(404).json({ message: 'Tarea no encontrada' });

        const nuevoTitulo = titulo !== undefined ? titulo.trim() : actual.rows[0].titulo;
        const nuevaDescripcion = descripcion !== undefined ? descripcion.trim() : actual.rows[0].descripcion;
        const nuevoEstado = completada !== undefined ? completada : actual.rows[0].completada;

        const result = await db.query(
            'UPDATE tareas SET titulo = $1, descripcion = $2, completada = $3 WHERE id = $4 AND usuario_id = $5 RETURNING *',
            [nuevoTitulo, nuevaDescripcion, nuevoEstado, id, req.session.userId]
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
        
        // Tareas agrupadas por día (últimos 7 días)
        const porDiaRes = await db.query(`
            SELECT TO_CHAR(creado_en, 'DD/MM') as dia, COUNT(*) as cantidad 
            FROM tareas 
            WHERE usuario_id = $1 
            GROUP BY dia 
            ORDER BY MIN(creado_en) ASC 
            LIMIT 7
        `, [req.session.userId]);

        const pomodorosRes = await db.query(
            'SELECT COUNT(*) FROM sesiones_pomodoro WHERE usuario_id = $1 AND tipo = $2',
            [req.session.userId, 'trabajo']
        );

        res.status(200).json({
            total: parseInt(totalRes.rows[0].count),
            completadas: parseInt(completadasRes.rows[0].count),
            pomodoros: parseInt(pomodorosRes.rows[0].count),
            porDia: porDiaRes.rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
};
