// 1. Cargar datos del usuario (Nombre, correo, etc.)
async function cargarPerfil() {
    try {
        const response = await fetch('/api/perfil', { credentials: 'same-origin' });
        
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json();
        
        // Buscar los elementos de tu HTML de diseño y actualizarlos
        // (Nota: Ajusta estos IDs si tu compañero les puso otros nombres en el HTML)
        const nombreElement = document.getElementById('userName') || document.querySelector('.hero-name');
        const emailElement = document.getElementById('userEmail') || document.querySelector('.user-email');
        
        if (nombreElement) {
            // Sacamos el nombre del correo antes del @
            const nombre = data.data.email.split('@')[0];
            nombreElement.textContent = nombre.charAt(0).toUpperCase() + nombre.slice(1);
        }
        if (emailElement) emailElement.textContent = data.data.email;

    } catch (error) {
        console.error("Error al cargar perfil:", error);
    }
}

// 2. Cargar el historial de Pomodoros (Para la tarjeta de la derecha)
async function cargarHistorialPomodoros() {
    const contenedorSesiones = document.getElementById('sesionesPomodoro') || document.querySelector('.sessions-container');
    const mensajeError = document.getElementById('errorSesiones');

    try {
        const response = await fetch('/api/pomodoros', { credentials: 'same-origin' });
        
        if (!response.ok) throw new Error("Error al obtener pomodoros");

        const pomodoros = await response.json();
        
        // Si tenemos un contenedor, lo limpiamos
        if (contenedorSesiones) {
            contenedorSesiones.innerHTML = '';
            
            if (pomodoros.length === 0) {
                contenedorSesiones.innerHTML = '<p style="color: #64748b; font-size: 0.9rem;">Aún no tienes sesiones registradas. ¡Empieza a enfocarte!</p>';
                return;
            }

            // Mostramos los últimos 5 pomodoros
            pomodoros.slice(0, 5).forEach(pom => {
                const fecha = new Date(pom.completado_en).toLocaleDateString();
                const div = document.createElement('div');
                div.style.display = 'flex';
                div.style.justifyContent = 'space-between';
                div.style.marginBottom = '8px';
                div.style.fontSize = '0.9rem';
                div.innerHTML = `
                    <span>🍅 Sesión de ${pom.duracion_minutos} min</span>
                    <span style="color: #94a3b8;">${fecha}</span>
                `;
                contenedorSesiones.appendChild(div);
            });
        }
        
        // Si había un mensaje de error en el HTML, lo ocultamos
        if (mensajeError) mensajeError.style.display = 'none';

    } catch (error) {
        console.error("Error:", error);
        if (mensajeError) mensajeError.style.display = 'block';
    }
}

// Ejecutar al cargar la página
cargarPerfil();
cargarHistorialPomodoros();

// Botón de logout (si tu compañero lo incluyó en el perfil)
const btnLogout = document.getElementById('btnLogout');
if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        window.location.href = 'login.html';
    });
}
