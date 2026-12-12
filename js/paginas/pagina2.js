/**
 * Página 2: Análisis Sensorial (Sabores en Camarón Entero) y Matriz Organoléptica
 * - KPIs sensoriales ponderados (Sabor Característico, Tierra, Combustible/Otro, Choclo, Gallinaza, Mangle)
 * - Dona de composición sensorial
 * - Ranking horizontal Top Camaroneras con Sabor Combustible (filtro interactivo)
 * - Tendencia temporal de defectos sensoriales
 * - Matriz Organoléptica filtrada para lotes con análisis sensorial (con Talla/Gramaje,
 *   % Fresco y Sano, Muda %, Atq. Bact. %, Brq. Osc y exportación CSV completa)
 */

import { calcularAnaliticaSabores } from '../agregaciones/sabores.js';
import { construirFilasMatriz } from '../agregaciones/matriz.js';
import {
    renderGraficaDonaSabores,
    renderGraficaTopCombustible,
    renderGraficaTendenciaSabores
} from '../render/graficas.js';
import { renderTablaMatriz, exportarFilasACSV } from '../render/tablas.js';
import { formatearLibras, formatearPorcentaje } from '../util/numeros.js';
import { escapeHtml } from '../util/texto.js';

export function renderPagina2(container, ctx) {
    const { lotesFiltrados, estado, actualizarEstado } = ctx;

    const sabores = calcularAnaliticaSabores(lotesFiltrados);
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
            <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sabor Característico</div>
                    <div class="text-xl font-extrabold text-emerald-700 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.caracteristicoPct, 1))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${sabores.totalLotesEvaluados} lotes evaluados</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sabor Tierra (Entero)</div>
                    <div class="text-xl font-extrabold text-amber-600 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.tierraPct, 2))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Ponderado por libras</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Combustible / Otro</div>
                    <div class="text-xl font-extrabold text-rose-600 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.combustiblePct, 2))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Aplica Clase D directa</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sabor Choclo</div>
                    <div class="text-xl font-extrabold text-orange-600 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.chocloPct, 2))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Ponderado por libras</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sabor Gallinaza</div>
                    <div class="text-xl font-extrabold text-sky-700 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.gallinazaPct, 2))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Ponderado por libras</div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sabor Mangle</div>
                    <div class="text-xl font-extrabold text-red-700 mt-1">${escapeHtml(formatearPorcentaje(sabores.kpis.manglePct, 2))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Ponderado por libras</div>
                </div>
            </div>

            <!-- Gráficas Sensoriales -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <h3 class="text-sm font-bold text-slate-800 mb-2">Composición Sensorial Global (Entero)</h3>
                    <div class="h-64 relative">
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
                    <div class="h-64 relative">
                        <canvas id="p2-chart-top-comb"></canvas>
                    </div>
                </div>

                <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <h3 class="text-sm font-bold text-slate-800 mb-2">Evolución Mensual de Defectos de Sabor</h3>
                    <div class="h-64 relative">
                        <canvas id="p2-chart-tendencia"></canvas>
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

    // Renderizar gráficas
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

    // Renderizar tabla
    renderTablaMatriz('p2-tabla-matriz', filasMatrizP2);

    // Eventos
    document.getElementById('p2-clear-cam')?.addEventListener('click', () => {
        actualizarEstado({ camaronera: '' });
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
