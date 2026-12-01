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
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        const errorValidacion = validarCredenciales(email, password);
        if (errorValidacion) return res.status(400).json({ status: 'fail', message: errorValidacion });

        const userExists = await db.query('SELECT id FROM usuarios WHERE email = $1', [email]);
        if (userExists.rows.length > 0) return res.status(409).json({ status: 'fail', message: 'El usuario ya existe' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await db.query(
            'INSERT INTO usuarios (email, password) VALUES ($1, $2) RETURNING id, email',
            [email, hashedPassword]
        );
        req.session.userId = newUser.rows[0].id;
        return res.status(201).json({ status: 'success', message: 'Usuario registrado', data: newUser.rows[0] });
    } catch (error) {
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
        const result = await db.query('SELECT id, email, creado_en FROM usuarios WHERE id = $1', [req.session.userId]);
        if (result.rows.length === 0) return res.status(404).json({ status: 'fail', message: 'Usuario no encontrado' });
        res.status(200).json({ status: 'success', data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'fail', message: 'Error en el servidor' });
    }
};
