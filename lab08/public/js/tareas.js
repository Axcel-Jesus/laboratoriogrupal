console.log("tareas.js cargado correctamente");

// ==========================================
// 1. LÓGICA DEL POMODORO CON NOTIFICACIONES
// ==========================================
let tiempo = 25 * 60;
let timerInterval = null;
let corriendo = false;
let enDescanso = false;
let minutosSeleccionados = 25;
const tituloOriginal = document.title;

if ("Notification" in window) {
    Notification.requestPermission();
}

function notificar(titulo, cuerpo) {
    if (Notification.permission === "granted") {
        new Notification(titulo, { body: cuerpo });
    }
}

const inputMinutos = document.getElementById('minutosConfig');
if (inputMinutos) {
    inputMinutos.addEventListener('change', (e) => {
        if (corriendo) {
            alert("Pausa el temporizador para cambiar el tiempo.");
            e.target.value = minutosSeleccionados;
            return;
        }
        minutosSeleccionados = parseInt(e.target.value) || 25;
        tiempo = minutosSeleccionados * 60;
        actualizarDisplay();
    });
}

function actualizarDisplay() {
    const min = String(Math.floor(tiempo / 60)).padStart(2, '0');
    const seg = String(tiempo % 60).padStart(2, '0');
    const timerElement = document.getElementById('timer');
    if (timerElement) timerElement.textContent = `${min}:${seg}`;
}

async function guardarPomodoroEnBD(duracion) {
    try {
        await fetch('/api/pomodoros', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ duracion: duracion })
        });
        cargarEstadisticas();
    } catch (error) { console.error(error); }
}

const btnStart = document.getElementById('btnStart');
if (btnStart) {
    btnStart.addEventListener('click', async () => {
        if (corriendo) {
            clearInterval(timerInterval);
            document.title = tituloOriginal;
            
            const minutosTranscurridos = Math.round(((minutosSeleccionados * 60) - tiempo) / 60);
            if (minutosTranscurridos > 0 && !enDescanso) {
                await guardarPomodoroEnBD(minutosTranscurridos);
            }
            
            tiempo = enDescanso ? 5 * 60 : minutosSeleccionados * 60;
            actualizarDisplay();
        } else {
            timerInterval = setInterval(async () => {
                if (tiempo <= 0) { 
                    clearInterval(timerInterval); 
                    corriendo = false;
                    
                    if (!enDescanso) {
                        await guardarPomodoroEnBD(minutosSeleccionados);
                        notificar("¡Pomodoro Completado! 🍅", "Es hora de un descanso de 5 minutos.");
                        alert("¡Buen trabajo! Comienza tu descanso de 5 minutos.");
                        enDescanso = true;
                        tiempo = 5 * 60;
                        actualizarDisplay();
                    } else {
                        notificar("Descanso Terminado ⏰", "Es hora de volver a enfocarse.");
                        alert("¡Descanso terminado! A darle con todo de nuevo.");
                        enDescanso = false;
                        tiempo = minutosSeleccionados * 60;
                        actualizarDisplay();
                    }
                    return; 
                }
                tiempo--;
                actualizarDisplay();
                document.title = enDescanso ? `☕ ${document.getElementById('timer').textContent} - Descanso` : `⏱️ ${document.getElementById('timer').textContent} - Enfoque`;
            }, 1000);
        }
        corriendo = !corriendo;
    });
}

// ==========================================
// 2. LÓGICA DEL TO-DO LIST
// ==========================================
const formTarea = document.getElementById('formTarea');
const listaTareas = document.getElementById('listaTareas');

async function cargarTareas() {
    if (!listaTareas) return;
    try {
        const response = await fetch('/api/tareas', { credentials: 'same-origin' });
        if (response.status === 401) return window.location.href = 'login.html';
        const tareas = await response.json();
        listaTareas.innerHTML = '';

        const total = tareas.length;
        const completadas = tareas.filter(t => t.completada).length;
        const porcentaje = total === 0 ? 0 : Math.round((completadas / total) * 100);
        
        const barra = document.getElementById('barraProgreso');
        if(barra) {
            barra.style.width = `${porcentaje}%`;
            document.getElementById('textoProgreso').textContent = `${porcentaje}% (${completadas}/${total})`;
        }

        if (tareas.length === 0) {
            listaTareas.innerHTML = '<p>No hay tareas pendientes. ¡A trabajar!</p>';
            return;
        }

        tareas.forEach(tarea => {
            const div = document.createElement('div');
            div.className = 'tarea-item';
            div.innerHTML = `
                <div style="display:flex; justify-content:space-between; width:100%; margin-bottom: 5px;">
                    <span class="${tarea.completada ? 'completada' : ''}" style="font-weight:bold; font-size:1.1rem;">${tarea.titulo}</span>
                    <div>
                        <button class="btn-accion btn-completar" onclick="completarTarea(${tarea.id}, '${tarea.titulo.replace(/'/g, "\\'")}', ${tarea.completada})">
                            ${tarea.completada ? 'Deshacer' : 'Completar'}
                        </button>
                        <button class="btn-accion btn-eliminar" onclick="eliminarTarea(${tarea.id})">X</button>
                    </div>
                </div>
                ${tarea.curso ? `<span style="font-size:0.8rem; color:#2563eb; background:#eff6ff; padding:2px 8px; border-radius:10px;">📚 ${tarea.curso}</span>` : ''}
                ${tarea.meta ? `<span style="font-size:0.85rem; color:#64748b; margin-top:5px;">🎯 ${tarea.meta}</span>` : ''}
                ${tarea.fecha_limite ? `<span style="font-size:0.8rem; color:#ef4444; margin-top:5px;">📅 Vence: ${new Date(tarea.fecha_limite).toLocaleString()}</span>` : ''}
            `;
            listaTareas.appendChild(div);
        });
    } catch (error) {
        listaTareas.innerHTML = `<p style="color:red;">Error al cargar.</p>`;
    }
}

if (formTarea) {
    formTarea.addEventListener('submit', async (e) => {
        e.preventDefault();
        const titulo = document.getElementById('titulo').value;
        const curso = document.getElementById('curso').value;
        const meta = document.getElementById('meta').value;
        const fecha_limite = document.getElementById('fecha_limite').value;

        try {
            await fetch('/api/tareas', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ titulo, curso, meta, fecha_limite })
            });
            document.getElementById('titulo').value = '';
            document.getElementById('curso').value = '';
            document.getElementById('meta').value = '';
            document.getElementById('fecha_limite').value = '';
            cargarTareas();
            cargarEstadisticas();
        } catch (error) { alert("Error al guardar"); }
    });
}

async function completarTarea(id, titulo, estadoActual) {
    await fetch(`/api/tareas/${id}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titulo: titulo, completada: !estadoActual })
    });
    cargarTareas();
    cargarEstadisticas();
}

async function eliminarTarea(id) {
    if (!confirm('¿Seguro que deseas eliminar esta tarea?')) return;
    await fetch(`/api/tareas/${id}`, { method: 'DELETE', credentials: 'same-origin' });
    cargarTareas();
    cargarEstadisticas();
}

// ==========================================
// 3. LÓGICA DEL DASHBOARD (CHART.JS Y HORAS)
// ==========================================
let miGrafico = null; 

async function cargarEstadisticas() {
    const canvas = document.getElementById('graficoTareas');
    if (!canvas) return; 

    try {
        const response = await fetch('/api/tareas/estadisticas', { credentials: 'same-origin' });
        if (!response.ok) return;
        const data = await response.json();

        if(document.getElementById('statHoras')) {
            document.getElementById('statHoras').textContent = data.horasTotales;
            document.getElementById('statRacha').textContent = data.racha + ' 🔥';
            document.getElementById('statTotal').textContent = data.total;
            document.getElementById('statCompletadas').textContent = data.completadas;
            document.getElementById('statPendientes').textContent = data.total - data.completadas;
        }

        const etiquetas = data.porDia.map(item => item.dia);
        const valoresHoras = data.porDia.map(item => (item.minutos / 60).toFixed(1));

        const ctx = canvas.getContext('2d');
        if (miGrafico) {
            miGrafico.destroy();
        }

        miGrafico = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: etiquetas,
                datasets: [{
                    label: 'Horas de concentración (1 pomodoro = 25 min)',
                    data: valoresHoras,
                    backgroundColor: 'rgba(139, 92, 246, 0.6)',
                    borderColor: 'rgba(139, 92, 246, 1)',
                    borderWidth: 1,
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: true } },
                scales: { y: { beginAtZero: true } }
            }
        });
    } catch (error) {
        console.error("Error al cargar estadísticas:", error);
    }
}

// ==========================================
// 4. CERRAR SESIÓN E INICIALIZACIÓN
// ==========================================
const btnLogout = document.getElementById('btnLogout');
if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        window.location.href = 'login.html';
    });
}

cargarTareas();
cargarEstadisticas();
