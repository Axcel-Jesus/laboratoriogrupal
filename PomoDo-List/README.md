# PomoDo-List

Aplicación Full Stack para gestionar tareas y registrar sesiones Pomodoro.

## Tecnologías

- Node.js y Express
- PostgreSQL / Supabase
- HTML5, CSS3 y JavaScript
- bcryptjs y express-session

## Instalación local

1. Instalar Node.js 18 o superior y PostgreSQL.
2. Crear la base de datos `pomodo_list`.
3. Ejecutar `database/schema.sql` en PostgreSQL.
4. Copiar `.env.example` como `.env` y completar los datos locales.
5. Ejecutar `node app.js`.
6. Abrir `http://localhost:3000`.

## Variables de entorno

- `DATABASE_URL`: conexión remota de Supabase o Render.
- `SESSION_SECRET`: clave secreta de las sesiones.
- `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME`: conexión local.

## Endpoints principales

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/perfil`
- `GET|POST /api/tareas`
- `PUT|DELETE /api/tareas/:id`
- `GET /api/tareas/estadisticas`
- `GET|POST /api/pomodoros`

Todas las rutas privadas requieren una sesión iniciada.
