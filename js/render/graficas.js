/**
 * Renderizado de gráficas con Chart.js (versión fijada en HTML) y plugin DataLabels.
 */

import { PALETA_COLORES } from '../config.js';

if (window.Chart && window.ChartDataLabels) {
    window.Chart.register(window.ChartDataLabels);
}

const instanciasGraficas = new Map();

export function destruirGrafica(canvasId) {
    if (instanciasGraficas.has(canvasId)) {
        instanciasGraficas.get(canvasId).destroy();
        instanciasGraficas.delete(canvasId);
    }
}

export function renderGraficaCascada(canvasId, cascadaData, onSelectBar) {
    destruirGrafica(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx || !window.Chart) return;

    const colores = [
        '#0284c7',
        PALETA_COLORES.rechazo,
        PALETA_COLORES.claseC,
        PALETA_COLORES.claseB,
        PALETA_COLORES.claseA
    ];

    const chart = new window.Chart(ctx, {
        type: 'bar',
        data: {
            labels: cascadaData.etiquetas,
            datasets: [{
                label: '% sobre Libras Recibidas',
                data: cascadaData.porcentajes,
                backgroundColor: colores,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_evt, elements) => {
                if (elements && elements.length > 0 && typeof onSelectBar === 'function') {
                    onSelectBar(elements[0].index);
                }
            },
            plugins: {
                legend: { display: false },
                datalabels: {
                    anchor: 'end',
                    align: 'top',
                    color: '#0f172a',
                    font: { weight: 'bold', size: 11 },
                    formatter: (val) => `${Number(val || 0).toFixed(1)}%`
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const idx = context.dataIndex;
                            const pct = Number(context.raw || 0).toFixed(1);
                            const lbs = Number(cascadaData.libras[idx] || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
                            return `${pct}% (${lbs} lbs)`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 115,
                    ticks: { callback: (v) => `${v}%` }
                }
            }
        }
    });

    instanciasGraficas.set(canvasId, chart);
}

export function renderGraficaDistribucionClases(canvasId, distData, claseActiva, onSelectClase) {
    destruirGrafica(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx || !window.Chart) return;

    const baseColors = [
        PALETA_COLORES.claseA,
        PALETA_COLORES.claseB,
        PALETA_COLORES.claseC,
        PALETA_COLORES.claseD
    ];

    const bgColors = distData.codigos.map((cod, idx) => {
        if (!claseActiva) return baseColors[idx];
        return cod === claseActiva ? baseColors[idx] : '#cbd5e1';
    });

    const chart = new window.Chart(ctx, {
        type: 'pie',
        data: {
            labels: distData.etiquetas,
            datasets: [{
                data: distData.porcentajes,
                backgroundColor: bgColors,
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_evt, elements) => {
                if (elements && elements.length > 0 && typeof onSelectClase === 'function') {
                    const idx = elements[0].index;
                    onSelectClase(distData.codigos[idx]);
                }
            },
            plugins: {
                legend: { position: 'bottom' },
                datalabels: {
                    color: '#ffffff',
                    font: { weight: 'bold', size: 11 },
                    formatter: (val) => val >= 2 ? `${Number(val).toFixed(1)}%` : ''
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const idx = context.dataIndex;
                            const pct = Number(context.raw || 0).toFixed(1);
                            const lbs = Number(distData.libras[idx] || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
                            return `${distData.etiquetas[idx]}: ${pct}% (${lbs} lbs)`;
                        }
                    }
                }
            }
        }
    });

    instanciasGraficas.set(canvasId, chart);
}

export function renderGraficaDonaSabores(canvasId, donaData) {
    destruirGrafica(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx || !window.Chart) return;

    const chart = new window.Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: donaData.labels,
            datasets: [{
                data: donaData.valores,
                backgroundColor: [
                    PALETA_COLORES.fresco,
                    PALETA_COLORES.combustible,
                    PALETA_COLORES.tierra,
                    PALETA_COLORES.choclo,
                    PALETA_COLORES.mangle,
                    PALETA_COLORES.gallinaza
                ],
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                datalabels: {
                    color: '#ffffff',
                    font: { weight: 'bold', size: 10 },
                    formatter: (val) => val >= 3 ? `${Number(val).toFixed(1)}%` : ''
                }
            }
        }
    });

    instanciasGraficas.set(canvasId, chart);
}

export function renderGraficaTopCombustible(canvasId, topItems, camaroneraActiva, onSelectCamaronera) {
    destruirGrafica(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx || !window.Chart) return;

    const labels = topItems.map((i) => i.camaronera);
    const vals = topItems.map((i) => Number(i.combustiblePct.toFixed(2)));
    const colors = topItems.map((i) =>
        (!camaroneraActiva || camaroneraActiva === i.camaronera)
            ? PALETA_COLORES.combustible
            : '#94a3b8'
    );

    const chart = new window.Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Combustible (%)',
                data: vals,
                backgroundColor: colors,
                borderRadius: 4
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_evt, elements) => {
                if (elements && elements.length > 0 && typeof onSelectCamaronera === 'function') {
                    const item = topItems[elements[0].index];
                    if (item) onSelectCamaronera(item.camaronera);
                }
            },
            plugins: {
                legend: { display: false },
                datalabels: {
                    anchor: 'end',
                    align: 'right',
                    color: '#0f172a',
                    font: { size: 10, weight: 'bold' },
                    formatter: (v) => `${Number(v || 0).toFixed(2)}%`
                }
            },
            scales: {
                x: { beginAtZero: true, ticks: { callback: (v) => `${v}%` } }
            }
        }
    });

    instanciasGraficas.set(canvasId, chart);
}

export function renderGraficaTendenciaSabores(canvasId, tendenciaData) {
    destruirGrafica(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx || !window.Chart) return;

    const palette = [
        PALETA_COLORES.tierra,
        PALETA_COLORES.choclo,
        PALETA_COLORES.mangle,
        PALETA_COLORES.gallinaza,
        PALETA_COLORES.combustible
    ];

    const datasets = tendenciaData.series.map((s, idx) => ({
        label: s.label,
        data: s.data.map((v) => Number((v || 0).toFixed(2))),
        borderColor: palette[idx % palette.length],
        backgroundColor: palette[idx % palette.length],
        tension: 0.25,
        fill: false
    }));

    const chart = new window.Chart(ctx, {
        type: 'line',
        data: {
            labels: tendenciaData.labels,
            datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                datalabels: { display: false }
            },
            scales: {
                y: { beginAtZero: true, ticks: { callback: (v) => `${v}%` } }
            }
        }
    });

    instanciasGraficas.set(canvasId, chart);
}

export function renderGraficaDispersionEspera(canvasId, dispersionData, loteSeleccionado, onSelectLote) {
    destruirGrafica(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx || !window.Chart) return;

    const puntosData = dispersionData.puntos.map((p) => ({
        x: p.x,
        y: p.y,
        lote: p.lote,
        camaronera: p.camaronera
    }));

    const pointColors = puntosData.map((p) => {
        if (!loteSeleccionado) return '#0284c7';
        return p.lote === loteSeleccionado ? PALETA_COLORES.alertaCritica : '#94a3b8';
    });

    const datasets = [
        {
            type: 'scatter',
            label: dispersionData.metrica === 'fresco' ? 'Fresco y Sano (%)' : 'Flácido + Cab. Floja (%)',
            data: puntosData,
            backgroundColor: pointColors,
            pointRadius: 5
        }
    ];

    if (dispersionData.lineaTendencia && dispersionData.lineaTendencia.length === 2) {
        datasets.push({
            type: 'line',
            label: 'Regresión Lineal',
            data: dispersionData.lineaTendencia,
            borderColor: '#ef4444',
            borderDash: [5, 5],
            pointRadius: 0,
            fill: false
        });
    }

    const chart = new window.Chart(ctx, {
        data: { datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_evt, elements) => {
                if (elements && elements.length > 0 && typeof onSelectLote === 'function') {
                    const el = elements[0];
                    if (el.datasetIndex === 0) {
                        const pt = puntosData[el.index];
                        if (pt && pt.lote) onSelectLote(pt.lote);
                    }
                }
            },
            plugins: {
                legend: { position: 'bottom' },
                datalabels: { display: false },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const raw = context.raw;
                            if (raw && raw.lote) {
                                return `Lote ${raw.lote} (${raw.camaronera}): ${raw.x} h | ${raw.y}%`;
                            }
                            return `Tendencia: ${Number(raw?.x || 0).toFixed(1)} h | ${Number(raw?.y || 0).toFixed(1)}%`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    title: { display: true, text: 'Espera FIFO (horas)' },
                    beginAtZero: true
                },
                y: {
                    title: {
                        display: true,
                        text: dispersionData.metrica === 'fresco' ? 'Fresco y Sano (%)' : 'Flácido + Cabeza Floja (%)'
                    },
                    beginAtZero: true
                }
            }
        }
    });

    instanciasGraficas.set(canvasId, chart);
}
