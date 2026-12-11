/**
 * Orquestación de la Página 1: Rendimiento y Calidad.
 * Incluye KPIs, cascada, distribución de clases (A, B, C, D), chips de filtro y sub-vistas
 * (Matriz Organoléptica vs Ranking de Camaroneras y Proveedores).
 */

import { calcularRendimientoYDistribucion } from '../agregaciones/rendimiento.js';
import { calcularFilasMatriz } from '../agregaciones/matriz.js';
import { calcularRankingCamaroneras } from '../agregaciones/ranking.js';
import { renderKpisPagina1 } from '../render/kpis.js';
import { renderGraficaCascada, renderGraficaDistribucionClases } from '../render/graficas.js';
import { renderTablaMatriz, renderTablaRankingCamaroneras, exportarFilasACSV } from '../render/tablas.js';
import { escapeHtml } from '../util/texto.js';

export function renderPagina1(containerEl, datosFiltrados, estado, onCambiarEstado) {
    const p1 = estado.pagina1;
    const lotes = datosFiltrados.consolidadoFiltrado || [];

    containerEl.innerHTML = `
        <div class="space-y-5">
            <div id="p1-kpis"></div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div class="card p-4" id="p1-card-cascada">
                    <h2 class="text-sm font-bold text-slate-700 mb-2">Flujo de Pérdida de Valor (% sobre Recibidas)</h2>
                    <div class="h-64"><canvas id="chart-cascada"></canvas></div>
                </div>
                <div class="card p-4" id="p1-card-clases">
                    <h2 class="text-sm font-bold text-slate-700 mb-2">Distribución de Clases (A, B, C, D)</h2>
                    <div class="h-64"><canvas id="chart-clases"></canvas></div>
                </div>
            </div>

            <div id="p1-chips" class="flex flex-wrap gap-2 items-center"></div>

            <div class="card p-4 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div class="inline-flex rounded-lg bg-slate-100 p-1">
                        <button type="button" id="btn-vista-matriz" class="subtab-btn px-4 py-1.5 rounded-md text-xs ${p1.vistaActiva === 'matriz' ? 'active' : 'text-slate-700'}">
                            Matriz Organoléptica
                        </button>
                        <button type="button" id="btn-vista-ranking" class="subtab-btn px-4 py-1.5 rounded-md text-xs ${p1.vistaActiva === 'ranking' ? 'active' : 'text-slate-700'}">
                            Ranking de Camaroneras y Proveedores
                        </button>
                    </div>

                    <div id="p1-controles-tabla" class="flex flex-wrap items-center gap-2"></div>
                </div>

                <div id="p1-contenido-tabla"></div>
            </div>
        </div>
    `;

    const rendimientoData = calcularRendimientoYDistribucion(lotes);
    renderKpisPagina1('p1-kpis', rendimientoData);

    renderGraficaCascada('chart-cascada', rendimientoData.cascada, (idx) => {
        if (idx === 2) {
            onCambiarEstado((st) => {
                st.pagina1.vistaActiva = 'ranking';
            });
        }
    });

    renderGraficaDistribucionClases('chart-clases', rendimientoData.distribucionClases, p1.claseGrafica, (codigo) => {
        onCambiarEstado((st) => {
            st.pagina1.claseGrafica = st.pagina1.claseGrafica === codigo ? null : codigo;
            st.pagina1.vistaActiva = 'matriz';
        });
    });

    const cardCascada = document.getElementById('p1-card-cascada');
    if (cardCascada) {
        cardCascada.addEventListener('dblclick', () => {
            onCambiarEstado((st) => {
                st.pagina1.camaroneraSeleccionada = null;
                st.pagina1.claseGrafica = null;
            });
        });
    }

    const cardClases = document.getElementById('p1-card-clases');
    if (cardClases) {
        cardClases.addEventListener('dblclick', () => {
            onCambiarEstado((st) => {
                st.pagina1.claseGrafica = null;
            });
        });
    }

    const chipsEl = document.getElementById('p1-chips');
    const chips = [];
    if (p1.camaroneraSeleccionada) {
        chips.push({
            key: 'camaronera',
            label: `Camaronera: ${p1.camaroneraSeleccionada} ✕`
        });
    }
    if (p1.claseGrafica) {
        chips.push({
            key: 'clase',
            label: `Clase ${p1.claseGrafica} ✕`
        });
    }

    if (chipsEl) {
        chipsEl.innerHTML = chips.map((c) => `
            <button type="button" data-chip="${escapeHtml(c.key)}" class="p1-chip px-3 py-1 rounded-full bg-sky-100 text-sky-900 border border-sky-300 text-xs font-semibold hover:bg-sky-200">
                ${escapeHtml(c.label)}
            </button>
        `).join('');

        chipsEl.querySelectorAll('.p1-chip').forEach((btn) => {
            btn.addEventListener('click', () => {
                const k = btn.getAttribute('data-chip');
                onCambiarEstado((st) => {
                    if (k === 'camaronera') st.pagina1.camaroneraSeleccionada = null;
                    if (k === 'clase') st.pagina1.claseGrafica = null;
                });
            });
        });
    }

    document.getElementById('btn-vista-matriz')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina1.vistaActiva = 'matriz'; });
    });

    document.getElementById('btn-vista-ranking')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina1.vistaActiva = 'ranking'; });
    });

    const controlesEl = document.getElementById('p1-controles-tabla');
    const contenidoEl = document.getElementById('p1-contenido-tabla');

    if (p1.vistaActiva === 'matriz') {
        const filasMatriz = calcularFilasMatriz(lotes, {
            camaroneraFiltro: p1.camaroneraSeleccionada,
            claseFiltro: p1.claseGrafica,
            textoBusqueda: p1.busquedaMatriz
        });

        if (controlesEl) {
            controlesEl.innerHTML = `
                <input id="p1-buscador-matriz" type="text" value="${escapeHtml(p1.busquedaMatriz)}" placeholder="Buscar lote, fecha, camaronera o piscina..." class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg w-64">
                <button id="p1-export-matriz" type="button" class="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
                    <i class="fa-solid fa-file-csv mr-1"></i>Exportar CSV
                </button>
            `;

            document.getElementById('p1-buscador-matriz')?.addEventListener('input', (e) => {
                const val = e.target.value;
                p1.busquedaMatriz = val;
                const actualizadas = calcularFilasMatriz(lotes, {
                    camaroneraFiltro: p1.camaroneraSeleccionada,
                    claseFiltro: p1.claseGrafica,
                    textoBusqueda: val
                });
                renderTablaMatriz('p1-contenido-tabla', actualizadas);
            });

            document.getElementById('p1-export-matriz')?.addEventListener('click', () => {
                exportarFilasACSV(
                    'matriz_organoleptica_omarsa.csv',
                    [
                        'Lote', 'Fecha', 'Camaronera', 'Piscina', 'Libras Recibidas',
                        '% Fresco Sano', 'Flácido %', 'Cab. Floja %', 'Hepatopáncreas Rev. %',
                        'Cabeza Naranja %', 'Muda %', 'Ataque Bact. %', 'Branquias Oscuras %',
                        'Tierra %', 'Sabor Choclo %', 'Combustible %', '% Clase A', '% Clase B',
                        '% Clase C', '% Clase D', '% Cola/Rechazo', 'Desviación/Descarte'
                    ],
                    filasMatriz.map((f) => [
                        f.lote, f.fecha, f.camaronera, f.piscina, Math.round(f.librasRecibidas),
                        f.frescoSanoPct.toFixed(1), f.flacidoPct.toFixed(1), f.cabFlojaPct.toFixed(1),
                        f.hepatopancreasPct.toFixed(1), f.cabezaNaranjaPct.toFixed(1), f.mudadoPct.toFixed(1),
                        f.ataqueBactPct.toFixed(1), f.branquiasOscurasPct.toFixed(1), f.tierraPct.toFixed(1),
                        f.chocloPct.toFixed(1), f.combustiblePct.toFixed(2),
                        f.pctA.toFixed(1), f.pctB.toFixed(1), f.pctC.toFixed(1),
                        f.pctD.toFixed(1), f.pctColaRechazo.toFixed(1), f.pctDesviacionDescarte.toFixed(1)
                    ])
                );
            });
        }

        if (contenidoEl) {
            renderTablaMatriz('p1-contenido-tabla', filasMatriz);
        }
    } else {
        if (controlesEl) {
            controlesEl.innerHTML = `<span class="text-xs text-slate-500">Haz clic en una fila para filtrar la matriz por camaronera.</span>`;
        }

        const rankingFilas = calcularRankingCamaroneras(lotes, null);
        renderTablaRankingCamaroneras('p1-contenido-tabla', rankingFilas, p1.camaroneraSeleccionada, (cam) => {
            onCambiarEstado((st) => {
                st.pagina1.camaroneraSeleccionada = st.pagina1.camaroneraSeleccionada === cam ? null : cam;
                st.pagina1.vistaActiva = 'matriz';
            });
        });
    }
}
