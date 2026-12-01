const { Pool } = require('pg');
require('dotenv').config();

const usarConexionRemota = Boolean(process.env.DATABASE_URL);
const connectionString = usarConexionRemota
    ? process.env.DATABASE_URL
    : `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`;

const pool = new Pool({
    connectionString,
    ...(usarConexionRemota ? { ssl: { rejectUnauthorized: false } } : {})
});

pool.on('error', (error) => {
    console.error('Error inesperado en la conexión PostgreSQL:', error);
});

module.exports = pool;
