const message = document.getElementById('message');
const logoutButton = document.getElementById('logoutButton');

async function loadProfile() {
    try {
        const response = await fetch('/api/perfil', {
            method: 'GET',
            credentials: 'same-origin'
        });
        const data = await response.json();
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        if (!response.ok) {
            message.textContent = data.message;
            message.className = 'error';
            return;
        }
        const email = data.data.email;
        document.getElementById('userId').textContent = data.data.id;
        document.getElementById('userEmail').textContent = email;
        document.getElementById('profileGreeting').textContent = `¡Hola, ${email.split('@')[0]}!`;
        document.getElementById('userAvatar').textContent = email.charAt(0).toUpperCase();

        const pomodoroResponse = await fetch('/api/pomodoros', { credentials: 'same-origin' });
        if (pomodoroResponse.ok) {
            const sesiones = await pomodoroResponse.json();
            const sesionesTrabajo = sesiones.filter((sesion) => sesion.tipo === 'trabajo');
            document.getElementById('pomodoroCount').textContent = sesionesTrabajo.length;
        } else {
            throw new Error('No se pudieron cargar tus sesiones Pomodoro');
        }
    } catch (error) {
        console.error(error);
        message.textContent = error.message || 'Error de conexión con el servidor';
        message.className = 'error';
    }
}

logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'same-origin'
        });
        if (!response.ok) throw new Error('No se pudo cerrar la sesión. Inténtalo otra vez.');
        window.location.href = 'login.html';
    } catch (error) {
        message.textContent = error.message;
        message.className = 'error';
        logoutButton.disabled = false;
    }
});

loadProfile();
