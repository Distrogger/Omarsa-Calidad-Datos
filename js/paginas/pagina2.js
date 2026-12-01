/**
 * Orquestación de la Página 2: Sabores y Combustible.
 */

import { calcularAnalisisSabores } from '../agregaciones/sabores.js';
import { renderKpisPagina2 } from '../render/kpis.js';
import { renderGraficaDonaSabores, renderGraficaTopCombustible, renderGraficaTendenciaSabores } from '../render/graficas.js';
import { renderTablaRankingSabores } from '../render/tablas.js';
import { escapeHtml } from '../util/texto.js';

export function renderPagina2(containerEl, datosFiltrados, estado, onCambiarEstado) {
    const p2 = estado.pagina2;
    const lotes = datosFiltrados.consolidadoFiltrado || [];

    containerEl.innerHTML = `
        <div class="space-y-5">
            <div id="p2-kpis"></div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div class="card p-4">
                    <h2 class="text-sm font-bold text-slate-700 mb-2">Distribución Global sobre Libras Recibidas</h2>
                    <div class="h-64"><canvas id="chart-dona-sabores"></canvas></div>
                </div>
                <div class="card p-4 lg:col-span-2">
                    <div class="flex items-center justify-between mb-2">
                        <h2 class="text-sm font-bold text-slate-700">Top Camaroneras con Combustible</h2>
                        ${p2.camaroneraSeleccionada ? `<button id="p2-clear-cam" type="button" class="text-xs px-2.5 py-1 rounded bg-sky-100 text-sky-900 font-semibold">${escapeHtml(p2.camaroneraSeleccionada)} ✕</button>` : ''}
                    </div>
                    <div class="h-64"><canvas id="chart-top-combustible"></canvas></div>
                </div>
            </div>

            <div class="card p-4">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 class="text-sm font-bold text-slate-700">Tendencia Diaria ${p2.camaroneraSeleccionada ? `- ${escapeHtml(p2.camaroneraSeleccionada)}` : '(Global)'}</h2>
                    <div class="inline-flex rounded-lg bg-slate-100 p-1">
                        <button id="btn-modo-atipicos" type="button" class="subtab-btn px-3 py-1 rounded text-xs ${p2.modoTendencia === 'atipicos' ? 'active' : 'text-slate-700'}">Todos los atípicos</button>
                        <button id="btn-modo-combustible" type="button" class="subtab-btn px-3 py-1 rounded text-xs ${p2.modoTendencia === 'combustible' ? 'active' : 'text-slate-700'}">Solo combustible</button>
                    </div>
                </div>
                <div class="h-64"><canvas id="chart-tendencia-sabores"></canvas></div>
            </div>

            <div class="card p-4">
                <h2 class="text-sm font-bold text-slate-700 mb-3">Ranking por Calidad de Sabor</h2>
                <div id="p2-ranking-sabores"></div>
            </div>
        </div>
    `;

    const analisis = calcularAnalisisSabores(lotes, {
        camaroneraSeleccionada: p2.camaroneraSeleccionada,
        modoTendencia: p2.modoTendencia
    });

    renderKpisPagina2('p2-kpis', analisis.kpis);
    renderGraficaDonaSabores('chart-dona-sabores', analisis.dona);

    const toggleCam = (cam) => {
        onCambiarEstado((st) => {
            st.pagina2.camaroneraSeleccionada = st.pagina2.camaroneraSeleccionada === cam ? null : cam;
        });
    };

    renderGraficaTopCombustible('chart-top-combustible', analisis.topCombustible, p2.camaroneraSeleccionada, toggleCam);
    renderGraficaTendenciaSabores('chart-tendencia-sabores', analisis.tendencia);
    renderTablaRankingSabores('p2-ranking-sabores', analisis.ranking, p2.camaroneraSeleccionada, toggleCam);

    document.getElementById('p2-clear-cam')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina2.camaroneraSeleccionada = null; });
    });

    document.getElementById('btn-modo-atipicos')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina2.modoTendencia = 'atipicos'; });
    });

    document.getElementById('btn-modo-combustible')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina2.modoTendencia = 'combustible'; });
    });
}
