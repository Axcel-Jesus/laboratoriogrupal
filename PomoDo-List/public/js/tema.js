(() => {
    const storageKey = 'pomodo-list-theme';
    const root = document.documentElement;

    function guardarTema(tema) {
        root.dataset.theme = tema;
        try {
            localStorage.setItem(storageKey, tema);
        } catch (error) {
            console.warn('No se pudo guardar la preferencia del tema:', error);
        }
    }

    try {
        const temaGuardado = localStorage.getItem(storageKey);
        if (temaGuardado === 'dark' || temaGuardado === 'light') {
            root.dataset.theme = temaGuardado;
        }
    } catch (error) {
        console.warn('No se pudo leer la preferencia del tema:', error);
    }

    document.addEventListener('DOMContentLoaded', () => {
        const button = document.createElement('button');
        button.className = 'theme-toggle';
        button.type = 'button';
        button.addEventListener('click', () => {
            guardarTema(root.dataset.theme === 'dark' ? 'light' : 'dark');
            actualizarBoton();
        });

        function actualizarBoton() {
            const oscuro = root.dataset.theme === 'dark';
            button.setAttribute('aria-pressed', String(oscuro));
            button.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
            button.innerHTML = `<span aria-hidden="true">${oscuro ? '☀' : '☾'}</span>`;
        }

        actualizarBoton();
        const navigation = document.querySelector('.landing-nav, .workspace-nav, .profile-nav');
        if (navigation) {
            navigation.appendChild(button);
        } else {
            button.classList.add('theme-toggle-floating');
            document.body.appendChild(button);
        }
    });
})();
