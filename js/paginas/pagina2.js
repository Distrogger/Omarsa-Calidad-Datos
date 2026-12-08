/**
 * Orquestación de la Página 2: Sabores y Combustible + Matriz Organoléptica.
 */

import { calcularAnalisisSabores } from '../agregaciones/sabores.js';
import { calcularFilasMatriz } from '../agregaciones/matriz.js';
import { renderKpisPagina2 } from '../render/kpis.js';
import { renderGraficaDonaSabores, renderGraficaTopCombustible, renderGraficaTendenciaSabores } from '../render/graficas.js';
import { renderTablaMatriz, exportarFilasACSV } from '../render/tablas.js';
import { escapeHtml } from '../util/texto.js';

function formatearEstadoBadge(estadoTexto) {
    const u = (estadoTexto || '').toUpperCase();
    if (u.includes('CRÍTICO') || u.includes('CRITICO')) {
        return `<span class="badge-red"><i class="fa-solid fa-triangle-exclamation mr-1"></i>${escapeHtml(estadoTexto)}</span>`;
    }
    if (u.includes('ALERTA')) {
        return `<span class="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full font-bold text-xs">${escapeHtml(estadoTexto)}</span>`;
    }
    if (u.includes('SOLO DESCABEZADO')) {
        return `<span class="bg-slate-200 text-slate-700 px-2 py-1 rounded-full font-semibold text-xs">${escapeHtml(estadoTexto)}</span>`;
    }
    if (u.includes('DESVIACIÓN') || u.includes('DESVIACION')) {
        return `<span class="badge-yellow">${escapeHtml(estadoTexto)}</span>`;
    }
    return `<span class="badge-green">${escapeHtml(estadoTexto || 'Óptimo')}</span>`;
}

function renderTablaRankingSaboresOriginal(containerId, ranking, camaroneraSeleccionada, onToggleCam) {
    const cont = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
    if (!cont) return;

    if (!Array.isArray(ranking) || ranking.length === 0) {
        cont.innerHTML = `
            <div class="text-center py-8 text-sm text-slate-500 font-semibold">
                No hay registros de sabores para los filtros seleccionados.
            </div>
        `;
        return;
    }

    cont.innerHTML = `
        <div class="overflow-x-auto">
            <table class="w-full gerencial-table whitespace-nowrap" id="table-ranking-sabores">
                <thead>
                    <tr>
                        <th>Pos.</th>
                        <th>Camaronera / Proveedor</th>
                        <th>Libras Recibidas</th>
                        <th class="bg-emerald-800">% Sabor Caract.</th>
                        <th class="bg-indigo-800">% Combustible Total</th>
                        <th class="bg-purple-800">% Comb. Cola</th>
                        <th>% Tierra Total</th>
                        <th>% Choclo</th>
                        <th>% Mangle</th>
                        <th>% Gallinaza</th>
                        <th>Estado Sensorial</th>
                    </tr>
                </thead>
                <tbody id="tbody-ranking-sabores">
                    ${ranking.map((r, idx) => {
                        const nombre = r.camaronera || r.nombre || 'Desconocida';
                        const esSeleccionada = camaroneraSeleccionada && nombre === camaroneraSeleccionada;
                        const combPct = Number(r.combustiblePct || 0);
                        const combColaPct = Number(r.combustibleColaPct || 0);
                        const carPct = Number(r.caracteristicoPct || 0);
                        const tierraPct = Number(r.tierraPct || 0);
                        const chocloPct = Number(r.chocloPct || 0);
                        const manglePct = Number(r.manglePct || 0);
                        const gallinazaPct = Number(r.gallinazaPct || 0);
                        const tieneComb = combPct > 0 || combColaPct > 0;

                        const rowBg = esSeleccionada
                            ? 'bg-sky-100/80 ring-1 ring-inset ring-sky-400'
                            : (tieneComb ? 'bg-rose-50/40 hover:bg-rose-50' : 'hover:bg-slate-50');

                        const posBadge = tieneComb
                            ? 'bg-rose-600'
                            : (carPct >= 90 ? 'bg-emerald-600' : 'bg-amber-500');

                        const estadoLabel = r.estadoInfo?.estado || 'Óptimo';

                        return `
                            <tr class="${rowBg} cursor-pointer transition" data-camaronera="${escapeHtml(nombre)}">
                                <td>
                                    <span class="${posBadge} text-white rounded-full w-6 h-6 flex items-center justify-center font-bold text-xs">${idx + 1}</span>
                                </td>
                                <td class="font-bold text-slate-800">${escapeHtml(nombre)}</td>
                                <td class="font-mono text-slate-600">${Math.round(Number(r.libras || 0)).toLocaleString('en-US')} lb</td>
                                <td class="font-bold text-emerald-700 bg-emerald-50/40">${carPct.toFixed(1)}%</td>
                                <td class="font-black ${combPct > 0 ? 'text-indigo-800 bg-indigo-100/70' : 'text-slate-400'}">${combPct.toFixed(2)}%</td>
                                <td class="${combColaPct > 0 ? 'text-purple-800 font-bold bg-purple-50' : 'text-slate-400'}">${combColaPct.toFixed(2)}%</td>
                                <td class="font-medium">${tierraPct.toFixed(1)}%</td>
                                <td class="font-medium">${chocloPct.toFixed(1)}%</td>
                                <td class="font-medium">${manglePct.toFixed(1)}%</td>
                                <td class="font-medium">${gallinazaPct.toFixed(1)}%</td>
                                <td>${formatearEstadoBadge(estadoLabel)}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;

    if (typeof onToggleCam === 'function') {
        cont.querySelectorAll('tbody tr[data-camaronera]').forEach((tr) => {
            tr.addEventListener('click', () => {
                const cam = tr.getAttribute('data-camaronera');
                if (cam) onToggleCam(cam);
            });
        });
    }
}

export function renderPagina2(containerEl, datosFiltrados, estado, onCambiarEstado) {
    const p2 = estado.pagina2 || {};
    const lotes = (datosFiltrados.consolidadoFiltrado || []).filter((l) => (l.Sabores?.lbs_muestra || 0) > 0);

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

            <div class="card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h2 class="text-sm font-bold text-slate-700">Matriz Organoléptica y Sensorial por Lote</h2>
                    <div class="flex flex-wrap items-center gap-2">
                        <input id="p2-buscador-matriz" type="text" value="${escapeHtml(p2.busquedaMatriz || '')}" placeholder="Buscar lote, camaronera o piscina..." class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg w-64">
                        <button id="p2-export-matriz" type="button" class="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
                            <i class="fa-solid fa-file-csv mr-1"></i>Exportar CSV
                        </button>
                    </div>
                </div>
                <div id="p2-matriz-organoleptica"></div>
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
    renderTablaRankingSaboresOriginal('p2-ranking-sabores', analisis.ranking, p2.camaroneraSeleccionada, toggleCam);

    const filasMatrizP2 = calcularFilasMatriz(lotes, {
        camaroneraFiltro: p2.camaroneraSeleccionada,
        textoBusqueda: p2.busquedaMatriz || ''
    });
    renderTablaMatriz('p2-matriz-organoleptica', filasMatrizP2);

    document.getElementById('p2-buscador-matriz')?.addEventListener('input', (e) => {
        const val = e.target.value;
        p2.busquedaMatriz = val;
        const actualizadas = calcularFilasMatriz(lotes, {
            camaroneraFiltro: p2.camaroneraSeleccionada,
            textoBusqueda: val
        });
        renderTablaMatriz('p2-matriz-organoleptica', actualizadas);
    });

    document.getElementById('p2-export-matriz')?.addEventListener('click', () => {
        exportarFilasACSV(
            'matriz_organoleptica_sabores_omarsa.csv',
            [
                'Lote', 'Fecha', 'Camaronera', 'Piscina', 'Libras Recibidas',
                '% Fresco Sano', 'Flácido %', 'Cab. Floja %', 'Hepatopáncreas Rev. %',
                'Cabeza Naranja %', 'Muda %', 'Ataque Bact. %', 'Branquias Oscuras %',
                'Tierra %', 'Sabor Choclo %', 'Combustible %', '% Clase A', '% Talla',
                '% Clase C', '% Clase D', '% Cola/Rechazo', 'No asignado'
            ],
            filasMatrizP2.map((f) => [
                f.lote, f.fecha, f.camaronera, f.piscina, Math.round(f.librasRecibidas),
                f.frescoSanoPct.toFixed(1), f.flacidoPct.toFixed(1), f.cabFlojaPct.toFixed(1),
                f.hepatopancreasPct.toFixed(1), f.cabezaNaranjaPct.toFixed(1), f.mudadoPct.toFixed(1),
                f.ataqueBactPct.toFixed(1), f.branquiasOscurasPct.toFixed(1), f.tierraPct.toFixed(1),
                f.chocloPct.toFixed(1), f.combustiblePct.toFixed(2),
                f.pctA.toFixed(1), f.pctTalla.toFixed(1), f.pctC.toFixed(1),
                f.pctD.toFixed(1), f.pctColaRechazo.toFixed(1), f.pctNoAsignado.toFixed(1)
            ])
        );
    });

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
