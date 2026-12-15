const message = document.getElementById('message');
const logoutButton = document.getElementById('logoutButton');
const profileEditForm = document.getElementById('profileEditForm');
const editProfileButton = document.getElementById('editProfileButton');
let profileUser = null;

function mostrarDatosPerfil(usuario) {
    profileUser = usuario;
    const email = usuario.email;
    const nombreCompleto = [usuario.nombres, usuario.apellidos].filter(Boolean).join(' ');
    document.getElementById('userId').textContent = usuario.id;
    document.getElementById('userName').textContent = nombreCompleto || 'Sin nombre registrado';
    document.getElementById('userAlias').textContent = `@${usuario.alias}`;
    document.getElementById('userEmail').textContent = email;
    document.getElementById('profileGreeting').textContent = `¡Hola, ${usuario.alias}!`;
    document.getElementById('userAvatar').textContent = (usuario.alias || email).charAt(0).toUpperCase();
    document.getElementById('editNombres').value = usuario.nombres || '';
    document.getElementById('editApellidos').value = usuario.apellidos || '';
    document.getElementById('editAlias').value = usuario.alias || '';
}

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
        mostrarDatosPerfil(data.data);

        const statsResponse = await fetch('/api/tareas/estadisticas', { credentials: 'same-origin' });
        if (statsResponse.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        if (!statsResponse.ok) throw new Error('No se pudo cargar tu actividad de enfoque.');

        const stats = await statsResponse.json();
        document.getElementById('pomodoroCount').textContent = stats.pomodoros ?? 0;
        document.getElementById('profileHours').textContent = stats.horasTotales ?? '0.0';
        document.getElementById('profileStreak').textContent = stats.racha ?? 0;
        if (typeof window.renderActivityChart !== 'function') {
            throw new Error('No se pudo iniciar el gráfico de actividad.');
        }
        window.renderActivityChart(document.getElementById('profileActivityChart'), stats.porDia);
    } catch (error) {
        console.error(error);
        message.textContent = error.message || 'Error de conexión con el servidor';
        message.className = 'error';
    }
}

editProfileButton.addEventListener('click', () => {
    profileEditForm.hidden = !profileEditForm.hidden;
    editProfileButton.textContent = profileEditForm.hidden ? 'Editar nombre y alias' : 'Cerrar edición';
});

document.getElementById('cancelProfileEdit').addEventListener('click', () => {
    mostrarDatosPerfil(profileUser);
    profileEditForm.hidden = true;
    editProfileButton.textContent = 'Editar nombre y alias';
    message.textContent = '';
});

profileEditForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const saveButton = profileEditForm.querySelector('button[type="submit"]');
    saveButton.disabled = true;
    message.textContent = '';

    try {
        const response = await fetch('/api/perfil', {
            method: 'PUT',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nombres: document.getElementById('editNombres').value,
                apellidos: document.getElementById('editApellidos').value,
                alias: document.getElementById('editAlias').value
            })
        });
        const data = await response.json();
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        if (!response.ok) throw new Error(data.message || 'No se pudo actualizar tu perfil.');

        mostrarDatosPerfil(data.data);
        profileEditForm.hidden = true;
        editProfileButton.textContent = 'Editar nombre y alias';
        message.textContent = 'Tu nombre y alias se actualizaron correctamente.';
        message.className = 'profile-message profile-success';
    } catch (error) {
        console.error('Error al editar el perfil:', error);
        message.textContent = error.message || 'No se pudo actualizar tu perfil.';
        message.className = 'profile-message';
    } finally {
        saveButton.disabled = false;
    }
});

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
