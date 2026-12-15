let tiempo = 25 * 60;
let timerInterval = null;
let corriendo = false;
let enDescanso = false;
let minutosSeleccionados = 25;
let tareaEnfoque = null;
let actividadVista = 'dias';
let actividadDesplazamiento = 0;
const tituloOriginal = document.title;

const timerElement = document.getElementById('timer');
const timerMinutesElement = document.getElementById('timerMinutes');
const timerSecondsElement = document.getElementById('timerSeconds');
const timerStatus = document.getElementById('timerStatus');
const timerButtonText = document.getElementById('timerButtonText');
const timerButtonIcon = document.getElementById('timerButtonIcon');
const listaTareas = document.getElementById('listaTareas');
const inputTarea = document.getElementById('titulo');
const graficoContainer = document.getElementById('graficoTareas');
const inputMinutos = document.getElementById('minutosConfig');
const timerMode = document.querySelector('.timer-mode');
const breakHint = document.getElementById('breakHint');
const activeTaskLabel = document.getElementById('activeTaskLabel');
const startButton = document.getElementById('btnStart');
const expandTimerButton = document.getElementById('btnExpandTimer');
const timerCard = document.querySelector('.timer-card');

function cambiarModoExpandido(expandido) {
    document.body.classList.toggle('timer-focus-mode', expandido);
    document.documentElement.classList.toggle('timer-focus-mode', expandido);
    timerCard.classList.toggle('timer-card-expanded', expandido);
    expandTimerButton.setAttribute('aria-pressed', String(expandido));
    expandTimerButton.setAttribute('aria-label', expandido ? 'Volver al tamaño normal' : 'Ampliar temporizador');
    expandTimerButton.title = expandido ? 'Volver al tamaño normal' : 'Ampliar temporizador';
}

expandTimerButton.addEventListener('click', () => {
    cambiarModoExpandido(!timerCard.classList.contains('timer-card-expanded'));
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && timerCard.classList.contains('timer-card-expanded')) {
        cambiarModoExpandido(false);
        expandTimerButton.focus();
    }
});

document.getElementById('todayDate').textContent = new Intl.DateTimeFormat('es-PE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
}).format(new Date());

async function cargarAliasPerfil() {
    try {
        const response = await fetch('/api/perfil', { credentials: 'same-origin' });
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        if (!response.ok) throw new Error('No se pudo cargar el alias del perfil.');
        const data = await response.json();
        document.getElementById('profileAliasLink').textContent = `@${data.data.alias}`;
        document.getElementById('profileLink').setAttribute('aria-label', `Mi perfil: ${data.data.alias}`);
    } catch (error) {
        console.error('Error al cargar el alias del perfil:', error);
    }
}

function sonarAlarma() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const context = new AudioContext();
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, context.currentTime);
    oscillator.connect(context.destination);
    oscillator.start();
    setTimeout(() => {
        oscillator.stop();
        context.close();
    }, 800);
}

function notificar(titulo, cuerpo) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(titulo, { body: cuerpo });
    }
}

async function registrarPomodoro(duracion, completada = true) {
    try {
        const response = await fetch('/api/pomodoros', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                duracion_minutos: duracion,
                tipo: 'trabajo',
                tarea_id: tareaEnfoque?.id ?? null,
                completada
            })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo guardar la sesión Pomodoro');
        await Promise.all([cargarEstadisticas(), tareaEnfoque ? cargarTareas() : Promise.resolve()]);
        return data;
    } catch (error) {
        console.error('No se pudo registrar el Pomodoro:', error);
        timerStatus.textContent = 'No se pudo guardar la sesión. Revisa tu conexión.';
        return null;
    }
}

function actualizarReloj() {
    const minutos = String(Math.floor(tiempo / 60)).padStart(2, '0');
    const segundos = String(tiempo % 60).padStart(2, '0');
    timerMinutesElement.textContent = minutos;
    timerSecondsElement.textContent = segundos;
    timerElement.setAttribute('aria-label', `${Number(minutos)} minutos y ${Number(segundos)} segundos restantes`);
    document.title = corriendo
        ? `${enDescanso ? '☕' : '⏱'} ${minutos}:${segundos} | PomoDo-List`
        : tituloOriginal;
}

async function finalizarTemporizador() {
    clearInterval(timerInterval);
    timerInterval = null;
    corriendo = false;
    inputMinutos.disabled = Boolean(tareaEnfoque);
    startButton.disabled = false;
    timerButtonIcon.textContent = '▶';
    if (enDescanso) {
        enDescanso = false;
        if (!tareaEnfoque) activeTaskLabel.textContent = 'Sin tarea seleccionada';
        tiempo = minutosSeleccionados * 60;
        timerMode.textContent = 'TRABAJO';
        timerStatus.textContent = 'Descanso terminado. Cuando quieras, empieza otro bloque.';
        breakHint.textContent = 'Tu siguiente bloque está listo.';
        timerButtonText.textContent = 'Comenzar enfoque';
        notificar('Descanso terminado', 'Es momento de volver a enfocarte.');
    } else {
        const resultado = await registrarPomodoro(minutosSeleccionados, true);
        enDescanso = true;
        tiempo = 5 * 60;
        timerMode.textContent = 'DESCANSO';
        if (resultado?.tareaCompletada) {
            timerStatus.textContent = `¡Tarea completada! Alcanzaste los ${resultado.pomodorosObjetivo} pomodoros planeados.`;
            tareaEnfoque = null;
            activeTaskLabel.textContent = 'Meta de pomodoros alcanzada';
        } else if (tareaEnfoque && resultado) {
            timerStatus.textContent = `Pomodoro guardado: ${resultado.pomodorosCompletados}/${resultado.pomodorosObjetivo} para esta tarea.`;
        } else {
            timerStatus.textContent = '¡Bloque completado! Te ganaste un descanso.';
        }
        breakHint.textContent = 'Descanso de 5 minutos. Respira y estírate.';
        timerButtonText.textContent = 'Iniciar descanso';
        notificar('¡Pomodoro completado! 🍅', 'Es hora de descansar 5 minutos.');
    }
    inputMinutos.disabled = Boolean(tareaEnfoque);
    sonarAlarma();
    actualizarReloj();
}

function cambiarDuracion() {
    if (tareaEnfoque) {
        minutosSeleccionados = tareaEnfoque.duracion;
        inputMinutos.value = String(minutosSeleccionados);
        timerStatus.textContent = 'La duración de esta tarea se mantiene según su planificación.';
        return;
    }
    const valor = Number.parseInt(inputMinutos.value, 10);
    if (!Number.isInteger(valor) || valor < 1 || valor > 120) {
        inputMinutos.value = String(minutosSeleccionados);
        return;
    }
    minutosSeleccionados = valor;
    if (!enDescanso) tiempo = minutosSeleccionados * 60;
    timerStatus.textContent = 'Duración actualizada';
    actualizarReloj();
}

inputMinutos.addEventListener('change', () => {
    if (corriendo) {
        inputMinutos.value = String(minutosSeleccionados);
        timerStatus.textContent = 'Pausa el temporizador para cambiar la duración.';
        return;
    }
    cambiarDuracion();
});

document.getElementById('btnStart').addEventListener('click', () => {
    if (corriendo) {
        clearInterval(timerInterval);
        timerInterval = null;
        corriendo = false;
        inputMinutos.disabled = Boolean(tareaEnfoque);
        startButton.disabled = false;
        const duracionTranscurrida = Math.floor(((minutosSeleccionados * 60) - tiempo) / 60);
        if (!enDescanso && duracionTranscurrida > 0) registrarPomodoro(duracionTranscurrida, false);
        if (enDescanso) {
            tiempo = 5 * 60;
        } else {
            tiempo = minutosSeleccionados * 60;
        }
        timerButtonText.textContent = enDescanso ? 'Continuar descanso' : 'Continuar enfoque';
        timerButtonIcon.textContent = '▶';
        timerStatus.textContent = 'Temporizador en pausa';
        actualizarReloj();
        return;
    }

    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
    corriendo = true;
    inputMinutos.disabled = true;
    startButton.disabled = false;
    timerButtonText.textContent = 'Pausar';
    timerButtonIcon.textContent = 'Ⅱ';
    timerStatus.textContent = enDescanso ? 'Disfruta tu pausa.' : 'Estás en modo enfoque. ¡Tú puedes!';
    actualizarReloj();
    timerInterval = setInterval(() => {
        tiempo--;
        actualizarReloj();
        if (tiempo <= 0) finalizarTemporizador();
    }, 1000);
});

document.getElementById('btnReset').addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = null;
    corriendo = false;
    enDescanso = false;
    inputMinutos.disabled = false;
    startButton.disabled = false;
    tareaEnfoque = null;
    activeTaskLabel.textContent = 'Sin tarea seleccionada';
    timerMode.textContent = 'TRABAJO';
    tiempo = minutosSeleccionados * 60;
    actualizarReloj();
    timerButtonText.textContent = 'Comenzar enfoque';
    timerButtonIcon.textContent = '▶';
    breakHint.textContent = 'Después de enfocarte, descansa 5 minutos.';
    timerStatus.textContent = 'Temporizador reiniciado';
});

function actualizarProgreso(tareas) {
    const total = tareas.length;
    const completadas = tareas.filter((tarea) => tarea.completada).length;
    const porcentaje = total === 0 ? 0 : Math.round((completadas / total) * 100);
    const barra = document.getElementById('barraProgreso');
    const progressTrack = barra.parentElement;

    barra.style.width = `${porcentaje}%`;
    progressTrack.setAttribute('aria-valuenow', porcentaje);
    document.getElementById('textoProgreso').textContent = `${porcentaje}% (${completadas}/${total})`;
    document.getElementById('taskCount').textContent = `${total} ${total === 1 ? 'tarea' : 'tareas'}`;
}

async function cargarTareas() {
    try {
        const response = await fetch('/api/tareas', { credentials: 'same-origin' });
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        if (!response.ok) throw new Error('No se pudieron cargar tus tareas.');

        const tareas = await response.json();
        listaTareas.replaceChildren();
        actualizarProgreso(tareas);

        if (tareas.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'task-empty';
            empty.textContent = 'Todavía no tienes tareas. Agrega la primera y empieza con un paso pequeño.';
            listaTareas.appendChild(empty);
            return;
        }

        tareas.forEach((tarea) => {
            const item = document.createElement('article');
            item.className = `task-item${tarea.completada ? ' is-complete' : ''}`;

            const checkButton = document.createElement('button');
            checkButton.className = 'task-check';
            checkButton.type = 'button';
            checkButton.dataset.action = 'toggle';
            checkButton.dataset.id = tarea.id;
            checkButton.setAttribute('aria-label', tarea.completada ? `Marcar ${tarea.titulo} como pendiente` : `Completar ${tarea.titulo}`);
            checkButton.textContent = tarea.completada ? '✓' : '';

            const title = document.createElement('span');
            title.className = 'task-title';
            title.textContent = tarea.titulo;

            const metadata = document.createElement('div');
            metadata.className = 'task-metadata';
            if (tarea.curso) {
                const courseTag = document.createElement('span');
                courseTag.className = 'task-tag';
                courseTag.textContent = `Curso: ${tarea.curso}`;
                metadata.appendChild(courseTag);
            }
            if (tarea.meta) {
                const goalTag = document.createElement('span');
                goalTag.className = 'task-tag task-tag-goal';
                goalTag.textContent = `Meta: ${tarea.meta}`;
                metadata.appendChild(goalTag);
            }
            if (tarea.fecha_limite) {
                const deadlineTag = document.createElement('span');
                deadlineTag.className = 'task-tag task-tag-deadline';
                deadlineTag.textContent = `Vence: ${new Date(tarea.fecha_limite).toLocaleString('es-PE', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                })}`;
                metadata.appendChild(deadlineTag);
            }
            const pomodorosCompletados = Number(tarea.pomodoros_completados) || 0;
            const pomodorosObjetivo = Number(tarea.pomodoros_objetivo) || 1;
            const porcentajeEnfoque = Math.min(100, Math.round((pomodorosCompletados / pomodorosObjetivo) * 100));
            const taskFocusProgress = document.createElement('div');
            taskFocusProgress.className = 'task-focus-progress';
            const focusProgressLabel = document.createElement('span');
            focusProgressLabel.textContent = `Enfoque: ${pomodorosCompletados}/${pomodorosObjetivo} pomodoros (${porcentajeEnfoque}%) · ${tarea.duracion_pomodoro} min c/u`;
            const focusProgressTrack = document.createElement('span');
            focusProgressTrack.className = 'task-focus-track';
            focusProgressTrack.setAttribute('role', 'progressbar');
            focusProgressTrack.setAttribute('aria-label', `Avance de enfoque para ${tarea.titulo}`);
            focusProgressTrack.setAttribute('aria-valuemin', '0');
            focusProgressTrack.setAttribute('aria-valuemax', '100');
            focusProgressTrack.setAttribute('aria-valuenow', String(porcentajeEnfoque));
            const focusProgressBar = document.createElement('span');
            focusProgressBar.style.width = `${porcentajeEnfoque}%`;
            focusProgressTrack.appendChild(focusProgressBar);
            taskFocusProgress.append(focusProgressLabel, focusProgressTrack);

            const actions = document.createElement('div');
            actions.className = 'task-actions';

            const startTaskButton = document.createElement('button');
            startTaskButton.className = 'task-action task-start-pomodoro';
            startTaskButton.type = 'button';
            startTaskButton.dataset.action = 'start-pomodoro';
            startTaskButton.dataset.id = tarea.id;
            startTaskButton.textContent = 'Iniciar pomodoro';
            startTaskButton.disabled = tarea.completada || corriendo || enDescanso;

            const toggleButton = document.createElement('button');
            toggleButton.className = 'task-action task-toggle';
            toggleButton.type = 'button';
            toggleButton.dataset.action = 'toggle';
            toggleButton.dataset.id = tarea.id;
            toggleButton.setAttribute('aria-label', tarea.completada ? 'Deshacer tarea' : 'Completar tarea');
            toggleButton.textContent = tarea.completada ? 'Deshacer' : 'Completar';

            const deleteButton = document.createElement('button');
            deleteButton.className = 'task-action task-delete';
            deleteButton.type = 'button';
            deleteButton.dataset.action = 'delete';
            deleteButton.dataset.id = tarea.id;
            deleteButton.setAttribute('aria-label', `Eliminar ${tarea.titulo}`);
            deleteButton.textContent = 'Eliminar';

            actions.append(startTaskButton, toggleButton, deleteButton);
            item.append(checkButton, title, actions);
            item.appendChild(taskFocusProgress);
            if (metadata.childElementCount > 0) item.appendChild(metadata);
            listaTareas.appendChild(item);
        });
    } catch (error) {
        console.error('Error al cargar tareas:', error);
        listaTareas.replaceChildren();
        const errorMessage = document.createElement('p');
        errorMessage.className = 'task-empty task-error';
        errorMessage.textContent = error.message;
        listaTareas.appendChild(errorMessage);
    }
}

document.getElementById('formTarea').addEventListener('submit', async (event) => {
    event.preventDefault();
    const titulo = inputTarea.value.trim();
    if (!titulo) return;
    const form = event.currentTarget;
    const curso = document.getElementById('curso').value.trim();
    const meta = document.getElementById('meta').value.trim();
    const fecha_limite = document.getElementById('fecha_limite').value;
    const pomodoros_objetivo = Number(document.getElementById('pomodorosObjetivo').value);
    const duracion_pomodoro = Number(document.getElementById('duracionPomodoro').value);

    try {
        const response = await fetch('/api/tareas', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ titulo, curso, meta, fecha_limite, pomodoros_objetivo, duracion_pomodoro })
        });
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || data.error || 'No se pudo agregar la tarea.');
        }
        inputTarea.value = '';
        form.reset();
        await Promise.all([cargarTareas(), cargarEstadisticas()]);
        inputTarea.focus();
    } catch (error) {
        console.error('Error al guardar tarea:', error);
        window.alert(error.message);
    }
});

listaTareas.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const id = button.dataset.id;
    const item = button.closest('.task-item');
    const isComplete = item.classList.contains('is-complete');

    try {
        button.disabled = true;
        if (button.dataset.action === 'start-pomodoro') {
            if (corriendo || enDescanso) {
                throw new Error('Termina o pausa el bloque actual antes de iniciar otro pomodoro.');
            }
            const response = await fetch('/api/tareas', { credentials: 'same-origin' });
            if (!response.ok) throw new Error('No se pudo cargar la tarea seleccionada.');
            const tareas = await response.json();
            const tarea = tareas.find((item) => String(item.id) === id);
            if (!tarea || tarea.completada) throw new Error('Esta tarea ya está completada o no existe.');

            tareaEnfoque = {
                id: tarea.id,
                titulo: tarea.titulo,
                duracion: Number(tarea.duracion_pomodoro) || 25
            };
            minutosSeleccionados = tareaEnfoque.duracion;
            inputMinutos.value = String(minutosSeleccionados);
            tiempo = minutosSeleccionados * 60;
            timerMode.textContent = 'TRABAJO';
            activeTaskLabel.textContent = `Enfoque: ${tarea.titulo}`;
            breakHint.textContent = `Pomodoro de ${minutosSeleccionados} min · meta: ${tarea.pomodoros_objetivo} bloques`;
            timerButtonText.textContent = 'Comenzar enfoque';
            timerStatus.textContent = 'Tarea seleccionada. Cuando quieras, empieza tu pomodoro.';
            actualizarReloj();
            button.disabled = false;
            startButton.click();
            await cargarTareas();
            return;
        }
        if (button.dataset.action === 'toggle') {
            const response = await fetch(`/api/tareas/${id}`, {
                method: 'PUT',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ completada: !isComplete })
            });
            if (!response.ok) throw new Error('No se pudo actualizar la tarea.');
        } else {
            if (!window.confirm('¿Quieres eliminar esta tarea?')) {
                button.disabled = false;
                return;
            }
            const response = await fetch(`/api/tareas/${id}`, {
                method: 'DELETE',
                credentials: 'same-origin'
            });
            if (!response.ok) throw new Error('No se pudo eliminar la tarea.');
        }
        await Promise.all([cargarTareas(), cargarEstadisticas()]);
    } catch (error) {
        console.error('Error al actualizar tareas:', error);
        window.alert(error.message);
        button.disabled = false;
    }
});

document.getElementById('btnLogout').addEventListener('click', async () => {
    const button = document.getElementById('btnLogout');
    button.disabled = true;
    try {
        const response = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        if (!response.ok) throw new Error('No se pudo cerrar la sesión.');
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
        window.alert(error.message);
        button.disabled = false;
    }
});

async function cargarEstadisticas() {
    try {
        const response = await fetch('/api/tareas/estadisticas', { credentials: 'same-origin' });
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        if (!response.ok) throw new Error('No se pudieron cargar las estadísticas.');

        const data = await response.json();
        document.getElementById('statTotal').textContent = data.total;
        document.getElementById('statCompletadas').textContent = data.completadas;
        document.getElementById('statPendientes').textContent = data.total - data.completadas;
        document.getElementById('statPomodoros').textContent = data.pomodoros || 0;
        document.getElementById('statHoras').textContent = data.horasTotales || '0.0';
        document.getElementById('statRacha').textContent = data.racha || 0;
        if (typeof window.renderActivityChart !== 'function') {
            throw new Error('No se pudo iniciar el gráfico de actividad.');
        }
        await cargarActividad();
    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
        graficoContainer.textContent = 'No se pudieron cargar tus estadísticas. Inténtalo de nuevo.';
    }
}

function actualizarControlesActividad(datos) {
    const periodo = document.getElementById('actividadPeriodo');
    const descripcion = document.getElementById('actividadDescripcion');
    const anterior = document.getElementById('actividadAnterior');
    const siguiente = document.getElementById('actividadSiguiente');
    const mensual = actividadVista === 'meses';

    descripcion.textContent = mensual ? 'Minutos de enfoque por mes' : 'Minutos de enfoque por día';
    if (actividadDesplazamiento === 0) {
        periodo.textContent = mensual ? 'Últimos 12 meses' : 'Últimos 7 días';
    } else {
        periodo.textContent = `${datos[0]?.dia || ''} – ${datos[datos.length - 1]?.dia || ''}`;
    }

    anterior.disabled = actividadDesplazamiento >= 1200;
    siguiente.disabled = actividadDesplazamiento === 0;
}

async function cargarActividad() {
    const controles = [
        document.getElementById('actividadVista'),
        document.getElementById('actividadAnterior'),
        document.getElementById('actividadSiguiente')
    ];
    controles.forEach((control) => { control.disabled = true; });
    try {
        const query = new URLSearchParams({
            vista: actividadVista,
            desplazamiento: String(actividadDesplazamiento)
        });
        const response = await fetch(`/api/tareas/actividad?${query}`, { credentials: 'same-origin' });
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        if (!response.ok) throw new Error('No se pudo cargar la actividad de enfoque.');

        const data = await response.json();
        actualizarControlesActividad(data.datos);
        window.renderActivityChart(graficoContainer, data.datos, data.vista);
    } catch (error) {
        console.error('Error al cargar actividad de enfoque:', error);
        graficoContainer.textContent = 'No se pudo cargar la actividad de enfoque. Inténtalo de nuevo.';
        document.getElementById('actividadPeriodo').textContent = 'No disponible';
    } finally {
        controles[0].disabled = false;
        controles[1].disabled = actividadDesplazamiento >= 1200;
        controles[2].disabled = actividadDesplazamiento === 0;
    }
}

document.getElementById('actividadVista').addEventListener('change', (event) => {
    actividadVista = event.target.value;
    actividadDesplazamiento = 0;
    cargarActividad();
});

document.getElementById('actividadAnterior').addEventListener('click', () => {
    if (actividadDesplazamiento < 1200) {
        actividadDesplazamiento++;
        cargarActividad();
    }
});

document.getElementById('actividadSiguiente').addEventListener('click', () => {
    if (actividadDesplazamiento > 0) {
        actividadDesplazamiento--;
        cargarActividad();
    }
});

actualizarReloj();
cargarAliasPerfil();
cargarTareas();
cargarEstadisticas();
