const nombresPeriodos = {
    dia: 'Hoy',
    semana: 'Esta semana',
    mes: 'Este mes',
    anio: 'Este año'
};

function formatearMinutos(minutos) {
    return `${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;
}

function inicializarRanking({ selectorId, listaId, posicionId, mensajeId }) {
    const selector = document.getElementById(selectorId);
    const lista = document.getElementById(listaId);
    const posicion = document.getElementById(posicionId);
    const mensaje = document.getElementById(mensajeId);

    async function cargarRanking() {
        const periodo = selector.value;
        lista.replaceChildren();
        posicion.textContent = '';
        mensaje.textContent = 'Cargando ranking...';

        try {
            const response = await fetch(`/api/ranking?periodo=${encodeURIComponent(periodo)}`, {
                credentials: 'same-origin'
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'No se pudo cargar el ranking.');

            if (data.top.length === 0) {
                mensaje.textContent = `Aún no hay sesiones de enfoque registradas para ${nombresPeriodos[periodo].toLowerCase()}.`;
            } else {
                mensaje.textContent = '';
                data.top.forEach((usuario) => {
                    const item = document.createElement('li');
                    item.className = `ranking-item ranking-place-${usuario.posicion}`;

                    const puesto = document.createElement('span');
                    puesto.className = 'ranking-place';
                    puesto.textContent = `#${usuario.posicion}`;

                    const alias = document.createElement('span');
                    alias.className = 'ranking-alias';
                    alias.textContent = usuario.alias;

                    const tiempo = document.createElement('strong');
                    tiempo.className = 'ranking-minutes';
                    tiempo.textContent = formatearMinutos(usuario.minutos);

                    item.append(puesto, alias, tiempo);
                    lista.append(item);
                });
            }

            if (data.posicionUsuario) {
                const { posicion: puesto, minutos } = data.posicionUsuario;
                posicion.textContent = puesto <= 3
                    ? `¡Estás en el top 3! Vas en el puesto #${puesto} con ${formatearMinutos(minutos)}.`
                    : `Tu posición: #${puesto} con ${formatearMinutos(minutos)}.`;
            } else if (data.sesionActiva) {
                posicion.textContent = `Aún no registras minutos de enfoque para ${nombresPeriodos[periodo].toLowerCase()}.`;
            } else {
                const loginLink = document.createElement('a');
                loginLink.href = 'login.html';
                loginLink.textContent = 'Inicia sesión para consultar tu puesto.';
                posicion.append(loginLink);
            }
        } catch (error) {
            console.error('Error al cargar el ranking:', error);
            mensaje.textContent = error.message || 'No se pudo cargar el ranking. Inténtalo de nuevo.';
        }
    }

    selector.addEventListener('change', cargarRanking);
    cargarRanking();
}

document.querySelectorAll('[data-ranking]').forEach((section) => {
    inicializarRanking({
        selectorId: section.dataset.selector,
        listaId: section.dataset.list,
        posicionId: section.dataset.position,
        mensajeId: section.dataset.message
    });
});
