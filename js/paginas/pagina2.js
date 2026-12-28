/**
 * Página 2: Análisis Sensorial (Sabores en Camarón Entero) y Matriz Organoléptica
 */

import { calcularAnalisisSabores } from '../agregaciones/sabores.js';
import { construirFilasMatriz } from '../agregaciones/matriz.js';
import {
    renderGraficaDonaSabores,
    renderGraficaTopCombustible,
    renderGraficaTendenciaSabores
} from '../render/graficas.js';
import { renderTablaMatriz, exportarFilasACSV } from '../render/tablas.js';
import { formatearLibras, formatearPorcentaje } from '../util/numeros.js';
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

export function renderPagina2(container, ...args) {
    const { lotesFiltrados, estado, actualizarEstado } = extraerDatosDeArgumentos(...args);

    const modoTendencia = estado.p2ModoTendencia || 'atipicos';
    const sabores = calcularAnalisisSabores(lotesFiltrados, {
        camaroneraSeleccionada: estado.camaronera || null,
        modoTendencia
    });

    const filasMatrizP2 = construirFilasMatriz(lotesFiltrados, {
        soloConSabor: true,
        busqueda: estado.p2Busqueda || '',
        filtroTierra: estado.p2FiltroTierra || '',
        filtroChoclo: estado.p2FiltroChoclo || '',
        filtroCombustible: estado.p2FiltroCombustible || ''
    });

    const totalLbsMuestra = filasMatrizP2.reduce((acc, f) => acc + (f.librasRecibidas || 0), 0);

    container.innerHTML = `
        <div class="space-y-4">
            <!-- KPIs Sensoriales -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sabor Característico</div>
                    <div class="text-xl font-extrabold text-emerald-700 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.caracteristicoPct, 1))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(formatearLibras(sabores.librasTotales))} lbs evaluadas</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Combustible / Otro</div>
                    <div class="text-xl font-extrabold text-rose-600 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.combustiblePct, 2))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Aplica Clase D directa</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sabor Tierra (Entero)</div>
                    <div class="text-xl font-extrabold text-amber-600 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.tierraPct, 1))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Muy leve + leve + fuerte</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Atípicos (Choclo/Mangle/Gall.)</div>
                    <div class="text-xl font-extrabold text-orange-600 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.atipicosTotalPct, 1))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Suma pond. otros sabores</div>
                </div>
            </div>

            <!-- Gráficas Sensoriales -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm lg:col-span-2">
                    <div class="flex items-center justify-between mb-2">
                        <h3 class="text-sm font-bold text-slate-800">Tendencia Diaria de Defectos</h3>
                        <select id="p2-select-tendencia" class="px-2 py-0.5 text-[11px] border border-slate-300 rounded bg-white">
                            <option value="atipicos" ${modoTendencia === 'atipicos' ? 'selected' : ''}>Todos los defectos</option>
                            <option value="combustible" ${modoTendencia === 'combustible' ? 'selected' : ''}>Solo Combustible</option>
                        </select>
                    </div>
                    <div class="h-80 relative">
                        <canvas id="p2-chart-tendencia"></canvas>
                    </div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <h3 class="text-sm font-bold text-slate-800 mb-2">Composición Sensorial Global (Entero)</h3>
                    <div class="h-72 relative">
                        <canvas id="p2-chart-dona"></canvas>
                    </div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <div class="flex items-center justify-between mb-2">
                        <h3 class="text-sm font-bold text-slate-800">Top Camaroneras - Sabor Combustible</h3>
                        ${estado.camaronera ? `
                            <button id="p2-clear-cam" class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[11px] font-semibold">
                                ${escapeHtml(estado.camaronera)} ✕
                            </button>
                        ` : '<span class="text-[11px] text-slate-500">Clic para filtrar</span>'}
                    </div>
                    <div class="h-72 relative">
                        <canvas id="p2-chart-top-comb"></canvas>
                    </div>
                </div>
            </div>

            <!-- Matriz Organoléptica con Evaluación Sensorial -->
            <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                        <h3 class="text-sm font-bold text-slate-800">Matriz Organoléptica - Lotes con Evaluación de Sabor</h3>
                        <p class="text-xs text-slate-500">
                            Mostrando <strong>${filasMatrizP2.length}</strong> lotes evaluados (${escapeHtml(formatearLibras(totalLbsMuestra))} lbs)
                        </p>
                    </div>

                    <div class="flex flex-wrap items-center gap-2">
                        <input
                            id="p2-search-matriz"
                            type="text"
                            value="${escapeHtml(estado.p2Busqueda || '')}"
                            placeholder="Buscar lote, camaronera, piscina o talla..."
                            class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg w-60 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />

                        <button
                            id="p2-toggle-tierra"
                            class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${estado.p2FiltroTierra === 'CON' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}"
                        >
                            Tierra &gt; 0%
                        </button>

                        <button
                            id="p2-toggle-choclo"
                            class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${estado.p2FiltroChoclo === 'CON' ? 'bg-orange-600 text-white border-orange-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}"
                        >
                            Choclo &gt; 0%
                        </button>

                        <button
                            id="p2-toggle-comb"
                            class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${estado.p2FiltroCombustible === 'CON' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}"
                        >
                            Combustible &gt; 0%
                        </button>

                        <button id="p2-export-matriz" class="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold">
                            Exportar Matriz CSV
                        </button>
                    </div>
                </div>

                <div id="p2-tabla-matriz"></div>
            </div>
        </div>
    `;

    renderGraficaDonaSabores('p2-chart-dona', sabores.dona);

    renderGraficaTopCombustible(
        'p2-chart-top-comb',
        sabores.topCombustible,
        estado.camaronera || '',
        (cam) => {
            const nueva = estado.camaronera === cam ? '' : cam;
            actualizarEstado({ camaronera: nueva });
        }
    );

    renderGraficaTendenciaSabores('p2-chart-tendencia', sabores.tendencia);

    renderTablaMatriz('p2-tabla-matriz', filasMatrizP2);

    document.getElementById('p2-clear-cam')?.addEventListener('click', () => {
        actualizarEstado({ camaronera: '' });
    });

    document.getElementById('p2-select-tendencia')?.addEventListener('change', (e) => {
        actualizarEstado({ p2ModoTendencia: e.target.value });
    });

    document.getElementById('p2-search-matriz')?.addEventListener('input', (e) => {
        actualizarEstado({ p2Busqueda: e.target.value });
    });

    document.getElementById('p2-toggle-tierra')?.addEventListener('click', () => {
        actualizarEstado({ p2FiltroTierra: estado.p2FiltroTierra === 'CON' ? '' : 'CON' });
    });

    document.getElementById('p2-toggle-choclo')?.addEventListener('click', () => {
        actualizarEstado({ p2FiltroChoclo: estado.p2FiltroChoclo === 'CON' ? '' : 'CON' });
    });

    document.getElementById('p2-toggle-comb')?.addEventListener('click', () => {
        actualizarEstado({ p2FiltroCombustible: estado.p2FiltroCombustible === 'CON' ? '' : 'CON' });
    });

    document.getElementById('p2-export-matriz')?.addEventListener('click', () => {
        exportarFilasACSV(
            'matriz_organoleptica_sabores_omarsa.csv',
            [
                'Lote', 'Fecha', 'Camaronera', 'Piscina', 'Talla / Gramaje', 'Libras Recibidas',
                '% Fresco y Sano', 'Muda %', 'Flácido %', 'Cab. Floja %', 'Hepatopáncreas Rev. %',
                'Cabeza Naranja %', 'Atq. Bact. %', 'Brq. Osc %',
                'Tierra %', 'Sabor Choclo %', 'Combustible %', '% Clase A', '% Clase B',
                '% Clase C', '% Clase D', '% Cola/Rechazo', 'Desviación/Descarte'
            ],
            filasMatrizP2.map((f) => [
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
