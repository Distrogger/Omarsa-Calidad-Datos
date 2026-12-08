/**
 * Orquestación de la Página 3: Tiempos de Espera FIFO y Calidad.
 * Incluye buscador por Lote y desglose por tanda/fracción de llegada.
 */

import { calcularAnalisisEsperaFIFO } from '../agregaciones/espera.js';
import { renderKpisPagina3 } from '../render/kpis.js';
import { renderTablaDetalladaFIFO, exportarFilasACSV } from '../render/tablas.js';
import { renderGraficaDispersionEspera } from '../render/graficas.js';
import { escapeHtml } from '../util/texto.js';

export function renderPagina3(containerEl, datosFiltrados, estado, onCambiarEstado) {
    const p3 = estado.pagina3;
    const recepcion = datosFiltrados.recepcionFiltrada || [];

    containerEl.innerHTML = `
        <div class="space-y-5">
            <div class="card p-4 flex flex-wrap items-center justify-between gap-4">
                <div class="flex flex-wrap items-center gap-4">
                    <div>
                        <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Buscar Lote</label>
                        <input id="p3-buscador-lote" type="text" value="${escapeHtml(p3.busquedaLote || '')}" placeholder="Ej: 1472966..." class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg w-48">
                    </div>
                    <div>
                        <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Turno</label>
                        <select id="p3-filtro-turno" class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">
                            <option value="TODOS" ${p3.turno === 'TODOS' ? 'selected' : ''}>Todos</option>
                            <option value="DIA" ${p3.turno === 'DIA' ? 'selected' : ''}>DIA</option>
                            <option value="NOCHE" ${p3.turno === 'NOCHE' ? 'selected' : ''}>NOCHE</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Flujo</label>
                        <select id="p3-filtro-flujo" class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">
                            <option value="TODOS" ${p3.flujo === 'TODOS' ? 'selected' : ''}>Todos</option>
                            <option value="DIRECTO" ${p3.flujo === 'DIRECTO' ? 'selected' : ''}>DIRECTO</option>
                            <option value="FRACCIONADO" ${p3.flujo === 'FRACCIONADO' ? 'selected' : ''}>FRACCIONADO</option>
                        </select>
                    </div>
                </div>

                <div id="p3-chips" class="flex flex-wrap gap-2 items-center"></div>
            </div>

            <div id="p3-kpis"></div>

            <div id="p3-titular" class="card px-4 py-3 text-sm font-semibold text-slate-800"></div>

            <div class="card p-4 space-y-3" id="p3-card-dispersion">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h2 class="text-sm font-bold text-slate-700">Dispersión Espera FIFO (horas) vs. Calidad</h2>
                    <div class="inline-flex rounded-lg bg-slate-100 p-1">
                        <button id="btn-disp-defectos" type="button" class="subtab-btn px-3 py-1 rounded text-xs ${p3.metricaDispersion === 'defectos' ? 'active' : 'text-slate-700'}">Flácido + Cabeza Floja %</button>
                        <button id="btn-disp-fresco" type="button" class="subtab-btn px-3 py-1 rounded text-xs ${p3.metricaDispersion === 'fresco' ? 'active' : 'text-slate-700'}">Fresco y Sano %</button>
                    </div>
                </div>
                <div class="h-72"><canvas id="chart-dispersion-fifo"></canvas></div>
            </div>

            <div class="card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h2 class="text-sm font-bold text-slate-700">Monitoreo FIFO y Desglose por Tanda / Llegada de Lote</h2>
                    <button id="p3-export-csv" type="button" class="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
                        <i class="fa-solid fa-file-csv mr-1"></i>Exportar CSV
                    </button>
                </div>
                <div id="p3-tabla-fifo"></div>
            </div>
        </div>
    `;

    const analisis = calcularAnalisisEsperaFIFO(recepcion, {
        turno: p3.turno,
        flujo: p3.flujo,
        loteSeleccionado: p3.loteSeleccionado,
        busquedaLote: p3.busquedaLote,
        metricaDispersion: p3.metricaDispersion
    });

    renderKpisPagina3('p3-kpis', 'p3-titular', analisis.kpis, analisis.titularResumen);

    renderGraficaDispersionEspera('chart-dispersion-fifo', analisis.dispersion, p3.loteSeleccionado, (lote) => {
        onCambiarEstado((st) => {
            st.pagina3.loteSeleccionado = st.pagina3.loteSeleccionado === lote ? null : lote;
        });
    });

    document.getElementById('p3-card-dispersion')?.addEventListener('dblclick', () => {
        onCambiarEstado((st) => {
            st.pagina3.loteSeleccionado = null;
        });
    });

    renderTablaDetalladaFIFO('p3-tabla-fifo', analisis.tablaDetallada, p3.loteSeleccionado);

    const chips = [];
    if (p3.loteSeleccionado) {
        chips.push({ key: 'lote', label: `Lote seleccionado: ${p3.loteSeleccionado} ✕` });
    }
    if (p3.busquedaLote) {
        chips.push({ key: 'busqueda', label: `Filtro Lote: "${p3.busquedaLote}" ✕` });
    }

    const chipsEl = document.getElementById('p3-chips');
    if (chipsEl) {
        chipsEl.innerHTML = chips.map((c) => `
            <button type="button" data-chip="${escapeHtml(c.key)}" class="p3-chip px-3 py-1 rounded-full bg-sky-100 text-sky-900 border border-sky-300 text-xs font-semibold hover:bg-sky-200">
                ${escapeHtml(c.label)}
            </button>
        `).join('');

        chipsEl.querySelectorAll('.p3-chip').forEach((btn) => {
            btn.addEventListener('click', () => {
                const k = btn.getAttribute('data-chip');
                onCambiarEstado((st) => {
                    if (k === 'lote') st.pagina3.loteSeleccionado = null;
                    if (k === 'busqueda') st.pagina3.busquedaLote = '';
                });
            });
        });
    }

    document.getElementById('p3-buscador-lote')?.addEventListener('input', (e) => {
        const val = e.target.value;
        onCambiarEstado((st) => {
            st.pagina3.busquedaLote = val;
        });
        const inp = document.getElementById('p3-buscador-lote');
        if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
        }
    });

    document.getElementById('p3-filtro-turno')?.addEventListener('change', (e) => {
        const val = e.target.value;
        onCambiarEstado((st) => { st.pagina3.turno = val; });
    });

    document.getElementById('p3-filtro-flujo')?.addEventListener('change', (e) => {
        const val = e.target.value;
        onCambiarEstado((st) => { st.pagina3.flujo = val; });
    });

    document.getElementById('btn-disp-defectos')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina3.metricaDispersion = 'defectos'; });
    });

    document.getElementById('btn-disp-fresco')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina3.metricaDispersion = 'fresco'; });
    });

    document.getElementById('p3-export-csv')?.addEventListener('click', () => {
        exportarFilasACSV(
            'monitoreo_fifo_fraccionado_omarsa.csv',
            [
                'Lote', 'Fecha', 'Camaronera', 'Piscina', 'Turno', 'Flujo',
                'Fracción / Tanda', 'Hora Llegada', 'Hora Proceso', 'Libras Embarque',
                'Espera Horas', '% Fresco Sano', 'Flácido+Cab.Floja %', 'Cab.Desp+Melanosis %'
            ],
            analisis.tablaDetallada.map((r) => [
                r.Lote, r.Fecha_Display, r.Camaronera, r.Piscina, r.Turno, r.Flujo,
                r.Fraccion_Label || 'Única', r.Hora_Llegada_Display || '-', r.Hora_Proceso_Display || '-',
                r.Total_Recibido, r.Espera_Horas !== null ? r.Espera_Horas.toFixed(2) : '',
                (r.Calidad?.fresco_sano_pond || 0).toFixed(1),
                ((r.Calidad?.flacido_pond || 0) + (r.Calidad?.cab_floja_pond || 0)).toFixed(1),
                ((r.Calidad?.cab_desprendida_pond || 0) + (r.Calidad?.melanosis_pond || 0)).toFixed(1)
            ])
        );
    });
}
