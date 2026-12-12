/**
 * Página 1: Resumen Ejecutivo y Rendimiento Industrial
 * - Gráfica de cascada Flujo de Pérdida de Valor (con colores originales y sin % en Recibido)
 * - Gráfica de pastel (dona) Distribución de Clases A - D
 * - Contenedor único con pestañas para alternar entre Matriz Organoléptica (primero) y Ranking de Camaroneras
 */

import { calcularRendimientoYDistribucion } from '../agregaciones/rendimiento.js';
import { calcularRankingCamaroneras } from '../agregaciones/ranking.js';
import { construirFilasMatriz } from '../agregaciones/matriz.js';
import { renderGraficaCascada, renderGraficaDistribucionClases } from '../render/graficas.js';
import {
    renderTablaRankingCamaroneras,
    renderTablaMatriz,
    exportarFilasACSV
} from '../render/tablas.js';
import { formatearLibras, formatearPorcentaje, formatearMoneda } from '../util/numeros.js';
import { escapeHtml } from '../util/texto.js';

function extraerDatosDeArgumentos(...args) {
    let lotes = null;
    let estado = {};
    let actualizarEstado = () => {};

    const esListaLotes = (arr) => Array.isArray(arr) && (arr.length === 0 || (arr[0] && typeof arr[0] === 'object' && ('Lote' in arr[0] || 'Libras_Recibidas' in arr[0])));

    for (const arg of args) {
        if (!arg) continue;
        if (typeof arg === 'function') {
            actualizarEstado = arg;
            continue;
        }
        if (esListaLotes(arg)) {
            lotes = arg;
            continue;
        }
        if (typeof arg === 'object') {
            if (arg.estado || arg.filtros) {
                estado = arg.estado || arg.filtros;
            } else if ('camaronera' in arg || 'fechaDesde' in arg || 'tabActiva' in arg || 'paginaActiva' in arg) {
                estado = arg;
            }
            for (const fnKey of ['actualizarEstado', 'setEstado', 'onStateChange', 'actualizarFiltros', 'onChange']) {
                if (typeof arg[fnKey] === 'function') actualizarEstado = arg[fnKey];
            }
            const candidatos = [
                arg.lotesFiltrados,
                arg.lotes,
                arg.datosFiltrados,
                arg.datos?.consolidado,
                arg.consolidado,
                arg.data
            ];
            for (const c of candidatos) {
                if (esListaLotes(c)) {
                    lotes = c;
                    break;
                }
            }
            if (!lotes) {
                for (const val of Object.values(arg)) {
                    if (esListaLotes(val)) {
                        lotes = val;
                        break;
                    }
                }
            }
        }
    }

    return {
        lotesFiltrados: Array.isArray(lotes) ? lotes : [],
        estado,
        actualizarEstado
    };
}

export function renderPagina1(container, ...args) {
    const { lotesFiltrados, estado, actualizarEstado } = extraerDatosDeArgumentos(...args);

    const kpis = calcularRendimientoYDistribucion(lotesFiltrados);
    const lotesClaseD = lotesFiltrados.filter((l) => l.Clasificacion_Final === 'D').length;
    const lotesCombustible = lotesFiltrados.filter((l) => (l.Sabores?.combustible_pond || 0) > 0).length;

    const ranking = calcularRankingCamaroneras(lotesFiltrados);
    const filasMatriz = construirFilasMatriz(lotesFiltrados, {
        busqueda: estado.p1Busqueda || '',
        filtroClase: estado.p1ClaseActiva || ''
    });

    const totalLbsMatriz = filasMatriz.reduce((acc, f) => acc + (f.librasRecibidas || 0), 0);
    const vistaTabla = estado.p1VistaTabla || 'matriz'; // 'matriz' por defecto primero, 'ranking' al alternar

    container.innerHTML = `
        <div class="space-y-4">
            <!-- Fila de KPIs Ejecutivos -->
            <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Libras Recibidas</div>
                    <div class="text-xl font-extrabold text-slate-900 mt-1">${escapeHtml(formatearLibras(kpis.librasRecibidas))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${lotesFiltrados.length} lotes en análisis</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Libras Procesadas</div>
                    <div class="text-xl font-extrabold text-emerald-700 mt-1">${escapeHtml(formatearLibras(kpis.librasProcesadas))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Liquidación OMIPROD</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Rendimiento Global</div>
                    <div class="text-xl font-extrabold text-sky-700 mt-1">${escapeHtml(formatearPorcentaje(kpis.rendimientoPct, 1))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Procesadas / Recibidas</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Valor Liquidado</div>
                    <div class="text-xl font-extrabold text-slate-900 mt-1">${escapeHtml(formatearMoneda(kpis.valorLiquidado))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Total facturado</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Lotes Clase D</div>
                    <div class="text-xl font-extrabold text-indigo-700 mt-1">${lotesClaseD}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Incluye regla combustible</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Alerta Combustible</div>
                    <div class="text-xl font-extrabold text-rose-600 mt-1">${lotesCombustible}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Lotes con sabor &gt; 0%</div>
                </div>
            </div>

            <!-- Gráficas Principales -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <div class="flex items-center justify-between mb-2">
                        <h3 class="text-sm font-bold text-slate-800">Flujo de Pérdida de Valor (% sobre Recibidas)</h3>
                        <span class="text-[11px] text-slate-500">Base: ${escapeHtml(formatearLibras(kpis.librasRecibidas))} lbs</span>
                    </div>
                    <div class="h-64 relative">
                        <canvas id="p1-chart-cascada"></canvas>
                    </div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <div class="flex items-center justify-between mb-2">
                        <h3 class="text-sm font-bold text-slate-800">Distribución de Calidad Procesada (Clases A - D)</h3>
                        <div class="flex items-center gap-2">
                            ${estado.p1ClaseActiva ? `
                                <button id="p1-clear-clase" class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[11px] font-semibold hover:bg-indigo-200">
                                    Filtro: Clase ${escapeHtml(estado.p1ClaseActiva)} ✕
                                </button>
                            ` : '<span class="text-[11px] text-slate-500">Clic en porción para filtrar matriz</span>'}
                        </div>
                    </div>
                    <div class="h-64 relative">
                        <canvas id="p1-chart-clases"></canvas>
                    </div>
                </div>
            </div>

            <!-- Contenedor Único de Tablas con Alternancia por Botón -->
            <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-200">
                    <div class="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
                        <button
                            id="p1-tab-matriz"
                            class="px-3.5 py-1.5 rounded-md text-xs font-bold transition ${vistaTabla === 'matriz' ? 'bg-sky-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}"
                        >
                            Matriz Organoléptica y Rendimiento por Lote
                        </button>
                        <button
                            id="p1-tab-ranking"
                            class="px-3.5 py-1.5 rounded-md text-xs font-bold transition ${vistaTabla === 'ranking' ? 'bg-sky-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}"
                        >
                            Ranking de Calidad por Camaronera / Proveedor
                        </button>
                    </div>

                    ${vistaTabla === 'matriz' ? `
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="text-xs text-slate-500 mr-1">
                                <strong>${filasMatriz.length}</strong> lotes (${escapeHtml(formatearLibras(totalLbsMatriz))} lbs)
                            </span>
                            <input
                                id="p1-search-matriz"
                                type="text"
                                value="${escapeHtml(estado.p1Busqueda || '')}"
                                placeholder="Buscar lote, camaronera, piscina o talla..."
                                class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg w-60 focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                            <select id="p1-select-clase" class="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
                                <option value="" ${!estado.p1ClaseActiva ? 'selected' : ''}>Todas las clases</option>
                                <option value="A" ${estado.p1ClaseActiva === 'A' ? 'selected' : ''}>Clase A</option>
                                <option value="B" ${estado.p1ClaseActiva === 'B' ? 'selected' : ''}>Clase B</option>
                                <option value="C" ${estado.p1ClaseActiva === 'C' ? 'selected' : ''}>Clase C</option>
                                <option value="D" ${estado.p1ClaseActiva === 'D' ? 'selected' : ''}>Clase D</option>
                            </select>
                            <button id="p1-export-matriz" class="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold">
                                Exportar Matriz CSV
                            </button>
                        </div>
                    ` : `
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="text-xs text-slate-500 mr-1">Clic en una fila para filtrar todo el tablero</span>
                            ${estado.camaronera ? `
                                <button id="p1-clear-cam" class="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800 text-xs font-semibold hover:bg-sky-200">
                                    Camaronera: ${escapeHtml(estado.camaronera)} ✕
                                </button>
                            ` : ''}
                            <button id="p1-export-ranking" class="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold">
                                Exportar Ranking CSV
                            </button>
                        </div>
                    `}
                </div>

                <div id="p1-contenedor-tabla-activa"></div>
            </div>
        </div>
    `;

    // Renderizar gráficas
    renderGraficaCascada('p1-chart-cascada', kpis.cascada);

    renderGraficaDistribucionClases(
        'p1-chart-clases',
        kpis.distribucionClases,
        estado.p1ClaseActiva || '',
        (claseCod) => {
            const nuevaClase = estado.p1ClaseActiva === claseCod ? '' : claseCod;
            actualizarEstado({ p1ClaseActiva: nuevaClase, p1VistaTabla: 'matriz' });
        }
    );

    // Renderizar tabla activa según pestaña
    if (vistaTabla === 'ranking') {
        renderTablaRankingCamaroneras(
            'p1-contenedor-tabla-activa',
            ranking,
            estado.camaronera || '',
            (camSeleccionada) => {
                const nuevaCam = estado.camaronera === camSeleccionada ? '' : camSeleccionada;
                actualizarEstado({ camaronera: nuevaCam });
            }
        );
    } else {
        renderTablaMatriz('p1-contenedor-tabla-activa', filasMatriz);
    }

    // Eventos de alternancia de pestañas
    document.getElementById('p1-tab-matriz')?.addEventListener('click', () => {
        if (vistaTabla !== 'matriz') actualizarEstado({ p1VistaTabla: 'matriz' });
    });

    document.getElementById('p1-tab-ranking')?.addEventListener('click', () => {
        if (vistaTabla !== 'ranking') actualizarEstado({ p1VistaTabla: 'ranking' });
    });

    // Eventos de filtros y exportaciones
    document.getElementById('p1-clear-clase')?.addEventListener('click', () => {
        actualizarEstado({ p1ClaseActiva: '' });
    });

    document.getElementById('p1-clear-cam')?.addEventListener('click', () => {
        actualizarEstado({ camaronera: '' });
    });

    document.getElementById('p1-search-matriz')?.addEventListener('input', (e) => {
        actualizarEstado({ p1Busqueda: e.target.value });
    });

    document.getElementById('p1-select-clase')?.addEventListener('change', (e) => {
        actualizarEstado({ p1ClaseActiva: e.target.value });
    });

    document.getElementById('p1-export-ranking')?.addEventListener('click', () => {
        exportarFilasACSV(
            'ranking_camaroneras_omarsa.csv',
            [
                '#', 'Camaronera', 'Estado', 'Lotes', 'Libras Procesadas',
                '% Fresco y Sano', '% Clase A', '% Clase B', '% Clase C', '% Clase D', '% Rechazo'
            ],
            ranking.map((r, i) => [
                i + 1,
                r.camaronera,
                r.semaforo.estado,
                r.lotesCount,
                Math.round(r.librasProcesadas),
                r.frescoSanoPct.toFixed(1),
                r.pctA.toFixed(1),
                r.pctB.toFixed(1),
                r.pctC.toFixed(1),
                r.pctD.toFixed(1),
                r.pctRechazo.toFixed(1)
            ])
        );
    });

    document.getElementById('p1-export-matriz')?.addEventListener('click', () => {
        exportarFilasACSV(
            'matriz_organoleptica_omarsa.csv',
            [
                'Lote', 'Fecha', 'Camaronera', 'Piscina', 'Talla / Gramaje', 'Libras Recibidas',
                '% Fresco y Sano', 'Muda %', 'Flácido %', 'Cab. Floja %', 'Hepatopáncreas Rev. %',
                'Cabeza Naranja %', 'Atq. Bact. %', 'Brq. Osc %',
                'Tierra %', 'Sabor Choclo %', 'Combustible %', '% Clase A', '% Clase B',
                '% Clase C', '% Clase D', '% Cola/Rechazo', 'Desviación/Descarte'
            ],
            filasMatriz.map((f) => [
                f.lote,
                f.fecha,
                f.camaronera,
                f.piscina,
                f.talla,
                Math.round(f.librasRecibidas),
                f.frescoSanoPct.toFixed(1),
                f.mudadoPct.toFixed(1),
                f.flacidoPct.toFixed(1),
                f.cabFlojaPct.toFixed(1),
                f.hepatopancreasPct.toFixed(1),
                f.cabezaNaranjaPct.toFixed(1),
                f.ataqueBactPct.toFixed(1),
                f.branquiasOscurasPct !== null ? f.branquiasOscurasPct.toFixed(1) : '',
                f.tierraPct.toFixed(1),
                f.chocloPct.toFixed(1),
                f.combustiblePct.toFixed(2),
                f.pctA.toFixed(1),
                f.pctB.toFixed(1),
                f.pctC.toFixed(1),
                f.pctD.toFixed(1),
                f.pctColaRechazo.toFixed(1),
                f.pctDesviacionDescarte.toFixed(1)
            ])
        );
    });
}
