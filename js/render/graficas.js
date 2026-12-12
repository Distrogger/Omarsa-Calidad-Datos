/**
 * Renderizado de todas las gráficas con Chart.js y chartjs-plugin-datalabels.
 */

import { PALETA_COLORES } from '../config.js';
import { formatearLibras, formatearPorcentaje } from '../util/numeros.js';

const chartsActivos = new Map();

function registrarPlugins() {
    if (window.Chart && window.ChartDataLabels) {
        window.Chart.register(window.ChartDataLabels);
    }
}

function destruirSiExiste(canvasId) {
    if (chartsActivos.has(canvasId)) {
        chartsActivos.get(canvasId).destroy();
        chartsActivos.delete(canvasId);
    }
}

function obtenerCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !window.Chart) return null;
    registrarPlugins();
    destruirSiExiste(canvasId);
    return canvas;
}

export function renderGraficaCascada(canvasId, cascada, onBarClick) {
    const canvas = obtenerCanvas(canvasId);
    if (!canvas) return;

    const chart = new window.Chart(canvas, {
        type: 'bar',
        data: {
            labels: cascada.etiquetas,
            datasets: [{
                label: '% sobre Recibido',
                data: cascada.porcentajes,
                backgroundColor: [
                    PALETA_COLORES?.azul || '#0284c7',
                    PALETA_COLORES?.gris || '#64748b',
                    PALETA_COLORES?.rojo || '#ef4444',
                    PALETA_COLORES?.ambar || '#f59e0b',
                    PALETA_COLORES?.verde || '#10b981'
                ],
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_, elements) => {
                if (elements && elements.length > 0 && typeof onBarClick === 'function') {
                    onBarClick(elements[0].index);
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const idx = ctx.dataIndex;
                            const lbs = formatearLibras(cascada.libras[idx] || 0);
                            if (idx === 0) {
                                return `${lbs} lbs`;
                            }
                            const pct = formatearPorcentaje(ctx.raw, 1);
                            return `${pct} (${lbs} lbs)`;
                        }
                    }
                },
                datalabels: {
                    anchor: 'end',
                    align: 'top',
                    color: '#1e293b',
                    font: { weight: 'bold', size: 11 },
                    formatter: (val, ctx) => (ctx.dataIndex === 0 ? '' : formatearPorcentaje(val, 1))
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

    chartsActivos.set(canvasId, chart);
}

export function renderGraficaDistribucionClases(canvasId, dist, claseActiva, onSliceClick) {
    const canvas = obtenerCanvas(canvasId);
    if (!canvas) return;

    const coloresBase = [
        PALETA_COLORES?.claseA || '#10b981',
        PALETA_COLORES?.claseB || '#f59e0b',
        PALETA_COLORES?.claseC || '#ef4444',
        PALETA_COLORES?.claseD || '#6366f1'
    ];

    const colores = dist.codigos.map((cod, i) => {
        if (!claseActiva) return coloresBase[i];
        return claseActiva === cod ? coloresBase[i] : `${coloresBase[i]}55`;
    });

    const chart = new window.Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: dist.etiquetas,
            datasets: [{
                label: 'Libras por Clase',
                data: dist.porcentajes,
                backgroundColor: colores,
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '55%',
            onClick: (_, elements) => {
                if (elements && elements.length > 0 && typeof onSliceClick === 'function') {
                    onSliceClick(dist.codigos[elements[0].index]);
                }
            },
            plugins: {
                legend: {
                    position: 'right',
                    labels: { boxWidth: 12, font: { size: 11 } }
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const idx = ctx.dataIndex;
                            const pct = formatearPorcentaje(ctx.raw, 1);
                            const lbs = formatearLibras(dist.libras[idx] || 0);
                            return `${dist.etiquetas[idx]}: ${pct} (${lbs} lbs)`;
                        }
                    }
                },
                datalabels: {
                    color: '#ffffff',
                    font: { weight: 'bold', size: 11 },
                    formatter: (val) => (val >= 2 ? formatearPorcentaje(val, 1) : '')
                }
            }
        }
    });

    chartsActivos.set(canvasId, chart);
}

export function renderGraficaDonaSabores(canvasId, dona) {
    const canvas = obtenerCanvas(canvasId);
    if (!canvas) return;

    const chart = new window.Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: dona.labels,
            datasets: [{
                data: dona.valores,
                backgroundColor: [
                    PALETA_COLORES?.verde || '#10b981',
                    PALETA_COLORES?.combustible || '#7c3aed',
                    PALETA_COLORES?.ambar || '#f59e0b',
                    '#f97316',
                    '#0284c7',
                    '#dc2626'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
                datalabels: {
                    color: '#ffffff',
                    font: { weight: 'bold', size: 10 },
                    formatter: (val) => (val >= 2 ? formatearPorcentaje(val, 1) : '')
                }
            }
        }
    });

    chartsActivos.set(canvasId, chart);
}

export function renderGraficaTopCombustible(canvasId, topLista, camSeleccionada, onBarClick) {
    const canvas = obtenerCanvas(canvasId);
    if (!canvas) return;

    const labels = topLista.map((item) => item.camaronera);
    const valores = topLista.map((item) => item.combustiblePct);
    const baseComb = PALETA_COLORES?.combustible || '#7c3aed';
    const basePeligro = PALETA_COLORES?.rojo || '#ef4444';

    const colores = labels.map((cam) => {
        if (!camSeleccionada) return baseComb;
        return camSeleccionada === cam ? basePeligro : `${baseComb}55`;
    });

    const chart = new window.Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Sabor Combustible (%)',
                data: valores,
                backgroundColor: colores,
                borderRadius: 6
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_, elements) => {
                if (elements && elements.length > 0 && typeof onBarClick === 'function') {
                    onBarClick(labels[elements[0].index]);
                }
            },
            plugins: {
                legend: { display: false },
                datalabels: {
                    anchor: 'end',
                    align: 'right',
                    color: '#1e293b',
                    font: { weight: 'bold', size: 10 },
                    formatter: (val) => formatearPorcentaje(val, 2)
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { callback: (v) => `${v}%` }
                }
            }
        }
    });

    chartsActivos.set(canvasId, chart);
}

export function renderGraficaTendenciaSabores(canvasId, tendencia) {
    const canvas = obtenerCanvas(canvasId);
    if (!canvas) return;

    const paleta = [
        '#f59e0b',
        '#f97316',
        '#0284c7',
        '#ef4444',
        '#7c3aed'
    ];

    const datasets = tendencia.series.map((s, idx) => ({
        label: s.label,
        data: s.data,
        borderColor: paleta[idx % paleta.length],
        backgroundColor: paleta[idx % paleta.length],
        tension: 0.25,
        fill: false,
        pointRadius: 3
    }));

    const chart = new window.Chart(canvas, {
        type: 'line',
        data: {
            labels: tendencia.labels,
            datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'top' },
                datalabels: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { callback: (v) => `${v}%` }
                }
            }
        }
    });

    chartsActivos.set(canvasId, chart);
}

export function renderGraficaDispersionFIFO(canvasId, dispersion, onPointClick) {
    const canvas = obtenerCanvas(canvasId);
    if (!canvas) return;

    const yLabel = dispersion.metrica === 'fresco'
        ? 'Fresco y Sano (%)'
        : 'Flácido + Cabeza Floja (%)';

    const datasets = [
        {
            type: 'scatter',
            label: 'Lotes en Recepción',
            data: dispersion.puntos,
            backgroundColor: dispersion.metrica === 'fresco'
                ? 'rgba(13, 148, 136, 0.7)'
                : 'rgba(225, 29, 72, 0.7)',
            pointRadius: 5,
            pointHoverRadius: 7
        }
    ];

    if (dispersion.lineaTendencia && dispersion.lineaTendencia.length === 2) {
        datasets.push({
            type: 'line',
            label: 'Tendencia Lineal',
            data: dispersion.lineaTendencia,
            borderColor: '#0f172a',
            borderWidth: 2,
            borderDash: [6, 4],
            pointRadius: 0,
            fill: false
        });
    }

    const chart = new window.Chart(canvas, {
        data: { datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_, elements) => {
                if (elements && elements.length > 0 && typeof onPointClick === 'function') {
                    const hit = elements.find((e) => e.datasetIndex === 0);
                    if (hit && dispersion.puntos[hit.index]) {
                        onPointClick(dispersion.puntos[hit.index].lote);
                    }
                }
            },
            plugins: {
                legend: { position: 'top' },
                datalabels: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const p = ctx.raw;
                            if (!p || !p.lote) return `${ctx.parsed.y.toFixed(1)}%`;
                            return `Lote ${p.lote} (${p.camaronera}) | Espera: ${p.x}h | ${yLabel}: ${p.y}%`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    beginAtZero: true,
                    title: { display: true, text: 'Horas de Espera FIFO' }
                },
                y: {
                    beginAtZero: true,
                    title: { display: true, text: yLabel },
                    ticks: { callback: (v) => `${v}%` }
                }
            }
        }
    });

    chartsActivos.set(canvasId, chart);
}

export const renderGraficaDispersionEspera = renderGraficaDispersionFIFO;
