const bcrypt = require('bcryptjs');
const db = require('../db');

const validarCredenciales = (email, password) => {
    if (typeof email !== 'string' || typeof password !== 'string') return 'Todos los campos son obligatorios';
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado || !password) return 'Todos los campos son obligatorios';
    if (emailNormalizado.length > 255 || !/^\S+@\S+\.\S+$/.test(emailNormalizado)) return 'Ingrese un correo electrónico válido';
    if (password.length < 6 || password.length > 128) return 'La contraseña debe tener entre 6 y 128 caracteres';
    return null;
};

exports.register = async (req, res) => {
    try {
        const nombres = typeof req.body.nombres === 'string' ? req.body.nombres.trim() : '';
        const apellidos = typeof req.body.apellidos === 'string' ? req.body.apellidos.trim() : '';
        const alias = typeof req.body.alias === 'string' ? req.body.alias.trim().toLowerCase() : '';
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        const errorValidacion = validarCredenciales(email, password);
        if (errorValidacion) return res.status(400).json({ status: 'fail', message: errorValidacion });
        if (!nombres || nombres.length > 100 || !apellidos || apellidos.length > 100) {
            return res.status(400).json({ status: 'fail', message: 'Ingrese nombres y apellidos de hasta 100 caracteres' });
        }
        if (!/^[a-z0-9_-]{3,24}$/.test(alias)) {
            return res.status(400).json({ status: 'fail', message: 'El alias debe tener 3–24 caracteres: letras, números, guion o guion bajo' });
        }

        const userExists = await db.query('SELECT id FROM usuarios WHERE email = $1', [email]);
        if (userExists.rows.length > 0) return res.status(409).json({ status: 'fail', message: 'El usuario ya existe' });
        const aliasExists = await db.query('SELECT id FROM usuarios WHERE alias = $1', [alias]);
        if (aliasExists.rows.length > 0) return res.status(409).json({ status: 'fail', message: 'Ese alias ya está en uso' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await db.query(
            'INSERT INTO usuarios (nombres, apellidos, alias, email, password) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, alias',
            [nombres, apellidos, alias, email, hashedPassword]
        );
        req.session.userId = newUser.rows[0].id;
        return res.status(201).json({ status: 'success', message: 'Usuario registrado', data: newUser.rows[0] });
    } catch (error) {
        if (error.code === '23505' && error.constraint === 'idx_usuarios_alias_unique') {
            return res.status(409).json({ status: 'fail', message: 'Ese alias ya está en uso' });
        }
        console.error(error);
        return res.status(500).json({ status: 'fail', message: 'Error en el servidor' });
    }
};

exports.login = async (req, res) => {
    try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        if (!email || !password) return res.status(400).json({ status: 'fail', message: 'Todos los campos son obligatorios' });

        const result = await db.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        if (result.rows.length === 0) return res.status(401).json({ status: 'fail', message: 'Credenciales inválidas' });

        const user = result.rows[0];
        const passwordCorrect = await bcrypt.compare(password, user.password);
        if (!passwordCorrect) return res.status(401).json({ status: 'fail', message: 'Credenciales inválidas' });

        req.session.regenerate((error) => {
            if (error) return res.status(500).json({ status: 'fail', message: 'Error al iniciar sesión' });
            req.session.userId = user.id;
            req.session.save((saveError) => {
                if (saveError) return res.status(500).json({ status: 'fail', message: 'Error al guardar la sesión' });
                return res.status(200).json({ status: 'success', message: 'Login exitoso', data: { id: user.id, email: user.email } });
            });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ status: 'fail', message: 'Error en el servidor' });
    }
};

exports.logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.status(500).json({ status: 'fail', message: 'Error al cerrar sesión' });
        res.clearCookie('connect.sid');
        return res.status(200).json({ status: 'success', message: 'Sesión cerrada' });
    });
};

exports.getProfile = async (req, res) => {
    try {
        const result = await db.query('SELECT id, nombres, apellidos, alias, email, creado_en FROM usuarios WHERE id = $1', [req.session.userId]);
        if (result.rows.length === 0) return res.status(404).json({ status: 'fail', message: 'Usuario no encontrado' });
        res.status(200).json({ status: 'success', data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'fail', message: 'Error en el servidor' });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const actual = await db.query(
            'SELECT nombres, apellidos, alias FROM usuarios WHERE id = $1',
            [req.session.userId]
        );
        if (actual.rows.length === 0) return res.status(404).json({ status: 'fail', message: 'Usuario no encontrado' });

        for (const field of ['nombres', 'apellidos', 'alias']) {
            if (req.body[field] !== undefined && typeof req.body[field] !== 'string') {
                return res.status(400).json({ status: 'fail', message: `${field} debe ser texto` });
            }
        }

        const nombres = req.body.nombres === undefined
            ? actual.rows[0].nombres
            : req.body.nombres.trim();
        const apellidos = req.body.apellidos === undefined
            ? actual.rows[0].apellidos
            : req.body.apellidos.trim();
        const aliasIngresado = req.body.alias === undefined ? '' : req.body.alias.trim().toLowerCase();
        const alias = aliasIngresado || actual.rows[0].alias;

        if (nombres.length > 100 || apellidos.length > 100) {
            return res.status(400).json({ status: 'fail', message: 'Nombres y apellidos deben tener como máximo 100 caracteres cada uno' });
        }
        if (!/^[a-z0-9_-]{3,24}$/.test(alias)) {
            return res.status(400).json({ status: 'fail', message: 'El alias debe tener 3–24 caracteres: letras, números, guion o guion bajo' });
        }

        const result = await db.query(
            `UPDATE usuarios
             SET nombres = $1, apellidos = $2, alias = $3
             WHERE id = $4
             RETURNING id, nombres, apellidos, alias, email, creado_en`,
            [nombres, apellidos, alias, req.session.userId]
        );
        if (result.rows.length === 0) return res.status(404).json({ status: 'fail', message: 'Usuario no encontrado' });
        res.status(200).json({ status: 'success', data: result.rows[0] });
    } catch (error) {
        if (error.code === '23505' && error.constraint === 'idx_usuarios_alias_unique') {
            return res.status(409).json({ status: 'fail', message: 'Ese alias ya está en uso' });
        }
        console.error('Error al actualizar el perfil:', error);
        res.status(500).json({ status: 'fail', message: 'No se pudo actualizar el perfil' });
    }
};
