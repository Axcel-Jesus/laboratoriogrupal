window.renderActivityChart = (container, days, vista = 'dias') => {
    if (!container) return;

    const values = days.map((day) => Number(day.minutos) || 0);
    const maxMinutes = Math.max(...values, 0);
    const chart = document.createElement('div');
    chart.className = 'activity-chart';
    chart.setAttribute('role', 'img');
    chart.setAttribute('aria-label', vista === 'meses'
        ? `Minutos de enfoque por mes durante los últimos doce meses; escala vertical de 0 a ${maxMinutes} minutos`
        : `Minutos de enfoque por día durante los últimos siete días; escala vertical de 0 a ${maxMinutes} minutos`);

    const axis = document.createElement('div');
    axis.className = 'activity-chart-y-axis';
    axis.setAttribute('aria-hidden', 'true');

    const axisTitle = document.createElement('span');
    axisTitle.className = 'activity-chart-y-title';
    axisTitle.textContent = 'Minutos';
    axis.append(axisTitle);

    const tickValues = maxMinutes === 0
        ? [0]
        : [...new Set([0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxMinutes * ratio)))];
    tickValues.forEach((value) => {
        const tick = document.createElement('span');
        tick.className = 'activity-chart-y-tick';
        tick.textContent = String(value);
        const position = maxMinutes === 0 ? 0 : (value / maxMinutes) * 100;
        tick.style.top = `${100 - position}%`;
        tick.style.transform = value === 0
            ? 'translateY(-100%)'
            : value === maxMinutes
                ? 'translateY(0)'
                : 'translateY(-50%)';
        axis.append(tick);
    });

    const plotArea = document.createElement('div');
    plotArea.className = 'activity-chart-plot-area';

    const plot = document.createElement('div');
    plot.className = 'activity-chart-plot';
    plot.style.gridTemplateColumns = `repeat(${days.length}, minmax(0, 1fr))`;

    days.forEach((day, index) => {
        const column = document.createElement('div');
        column.className = 'activity-chart-day';

        const track = document.createElement('div');
        track.className = 'activity-chart-track';

        const bar = document.createElement('span');
        bar.className = 'activity-chart-bar';
        const barHeight = maxMinutes === 0 ? 0 : (values[index] / maxMinutes) * 100;
        bar.style.height = `${barHeight}%`;
        const minutos = values[index];
        const unidad = minutos === 1 ? 'minuto' : 'minutos';
        const unidadTiempo = vista === 'meses' ? 'en' : 'el';
        bar.title = `${day.dia}: ${minutos} ${unidad} de enfoque`;
        bar.setAttribute('aria-label', `${minutos} ${unidad} de enfoque ${unidadTiempo} ${day.dia}`);
        track.append(bar);

        column.append(track);
        plot.append(column);
    });

    const labels = document.createElement('div');
    labels.className = 'activity-chart-labels';
    labels.style.gridTemplateColumns = `repeat(${days.length}, minmax(0, 1fr))`;
    days.forEach((day) => {
        const label = document.createElement('span');
        label.className = 'activity-chart-label';
        label.textContent = day.dia;
        label.title = day.dia;
        labels.append(label);
    });

    plotArea.append(plot, labels);
    chart.append(axis, plotArea);

    const totalMinutes = values.reduce((total, minutes) => total + minutes, 0);
    container.replaceChildren(chart);
    if (totalMinutes === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'activity-chart-empty';
        emptyMessage.textContent = 'Aún no hay sesiones en este periodo. Inicia un bloque de enfoque y aquí verás tu progreso.';
        container.append(emptyMessage);
    }
};
