# PomoDo-List

Aplicación Full Stack para gestionar tareas y registrar sesiones Pomodoro.

Incluye registro con nombres, apellidos y alias público; ranking de enfoque por día, semana (lunes a domingo), mes y año; tareas con curso/proyecto, meta y fecha límite opcionales; planificación de Pomodoros por tarea; y estadísticas de actividad en el dashboard y el perfil.

El tema claro/oscuro se puede cambiar desde cualquier página; la preferencia queda guardada en el navegador y se conserva al navegar entre secciones.

## Tecnologías

- Node.js y Express
- PostgreSQL / Supabase
- HTML5, CSS3 y JavaScript
- bcryptjs y express-session

## Instalación local

1. Instalar Node.js 18 o superior y PostgreSQL.
2. Crear la base de datos `pomodo_list`.
3. Ejecutar `database/schema.sql` en PostgreSQL. El script crea el esquema inicial y añade de forma idempotente las columnas de alias y nombre, planificación de Pomodoros por tarea, marca de sesiones completas e índices necesarios. Las cuentas antiguas reciben un alias generado desde el correo y su ID.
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
- `PUT /api/perfil` (los nombres son opcionales; dejar el alias vacío conserva el actual; el correo no se modifica)
- `GET /api/ranking?periodo=dia|semana|mes|anio`
- `GET|POST /api/tareas`
- `PUT|DELETE /api/tareas/:id`
- `GET /api/tareas/estadisticas`
- `GET /api/tareas/actividad?vista=dias|meses&desplazamiento=0`
- `GET|POST /api/pomodoros`

Todas las rutas privadas requieren una sesión iniciada.

## Temporizador y dashboard

- El temporizador permite configurar entre 1 y 120 minutos de enfoque.
- El botón con icono de video amplía la tarjeta del temporizador para enfocarse en el Pomodoro; en computadora y celular usa una pantalla negra sin el aro del reloj y con el tiempo en números grandes. En celulares, minutos y segundos se apilan para ajustarse a la pantalla. El mismo botón o la tecla Escape la devuelve a su tamaño normal.
- Al terminar un bloque de trabajo, registra la sesión y habilita un descanso de 5 minutos.
- Al crear una tarea se define cuántos Pomodoros requiere y la duración de cada uno (25 minutos por defecto). El progreso se calcula con los bloques completos; al alcanzar la meta, la tarea se completa automáticamente. También puede completarse manualmente antes.
- Se puede pausar; si ya transcurrió al menos un minuto, se registra el tiempo enfocado como sesión parcial, sin contar como un Pomodoro completado para la meta de la tarea.
- El dashboard y el perfil muestran las sesiones Pomodoro, las horas acumuladas y la racha de días con actividad; ambos incluyen el gráfico de minutos de enfoque de los últimos siete días, incluso cuando aún no hay sesiones registradas. Al pasar por una barra se muestra el tiempo exacto de enfoque de ese día.
- En Tareas, el gráfico de actividad se puede consultar por días (bloques de 7 días) o por meses (bloques de 12 meses), con navegación hacia periodos anteriores y de regreso al actual; el eje vertical muestra los minutos y se ajusta al máximo del periodo.
- El ranking es público y muestra solo alias y minutos de enfoque; cuando el usuario tiene sesión iniciada, también informa su posición aunque quede fuera de los tres primeros.
