const registerForm = document.getElementById('registerForm');
const message = document.getElementById('message');

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const nombres = document.getElementById('nombres').value.trim();
    const apellidos = document.getElementById('apellidos').value.trim();
    const alias = document.getElementById('alias').value.trim().toLowerCase();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!nombres || !apellidos || !alias || !email || !password) {
        message.textContent = 'Todos los campos son obligatorios';
        message.className = 'error';
        return;
    }
    if (!/^[a-zA-Z0-9_-]{3,24}$/.test(alias)) {
        message.textContent = 'El alias debe tener 3–24 caracteres: letras, números, guion o guion bajo.';
        message.className = 'error';
        return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        message.textContent = 'Ingrese un correo electrónico válido';
        message.className = 'error';
        return;
    }
    if (password.length < 6 || password.length > 128) {
        message.textContent = 'La contraseña debe tener entre 6 y 128 caracteres';
        message.className = 'error';
        return;
    }

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombres, apellidos, alias, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.message;
            message.className = 'error';
            return;
        }

        message.textContent = 'Registro exitoso. Redirigiendo al login...';
        message.className = 'success';
        setTimeout(() => { window.location.href = 'login.html'; }, 1200);
    } catch (error) {
        console.error(error);
        message.textContent = 'Error de conexión con el servidor';
        message.className = 'error';
    }
});
