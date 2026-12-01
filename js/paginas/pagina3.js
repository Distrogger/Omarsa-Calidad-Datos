/**
 * Orquestación de la Página 3: Tiempos de Espera FIFO y Calidad.
 */

import { calcularAnalisisEsperaFIFO } from '../agregaciones/espera.js';
import { renderKpisPagina3 } from '../render/kpis.js';
import { renderMapaCalorEspera, renderTablaDetalladaFIFO, exportarFilasACSV } from '../render/tablas.js';
import { renderGraficaDispersionEspera } from '../render/graficas.js';
import { escapeHtml } from '../util/texto.js';

const NOMBRES_DIA = {
    0: 'Domingo',
    1: 'Lunes',
    2: 'Martes',
    3: 'Miércoles',
    4: 'Jueves',
    5: 'Viernes',
    6: 'Sábado'
};

function normalizarModoDispersion(modo) {
    if (modo === 'separado' || modo === 'flacido_cab_floja' || modo === 'fresco') {
        return modo;
    }
    return modo === 'defectos' ? 'defectos' : 'separado';
}

export function renderPagina3(containerEl, datosFiltrados, estado, onCambiarEstado) {
    const p3 = estado.pagina3 || {};
    const recepcion = datosFiltrados.recepcionFiltrada || [];
    const modoDisp = normalizarModoDispersion(p3.metricaDispersion);

    containerEl.innerHTML = `
        <div class="space-y-5">
            <div class="card p-4 flex flex-wrap items-center justify-between gap-4">
                <div class="flex flex-wrap items-center gap-4">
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

            <div class="card p-4 space-y-2">
                <div class="flex items-center justify-between">
                    <h2 class="text-sm font-bold text-slate-700">Mapa de Calor de Espera FIFO por Día y Franja Horaria (2h)</h2>
                    <span class="text-[11px] text-slate-500">Rojo: espera promedio &gt; 8h (&ge; 3 lotes) · Gris: muestra baja (&lt; 3 lotes)</span>
                </div>
                <div id="p3-mapa-calor"></div>
            </div>

            <div class="card p-4 space-y-3" id="p3-card-dispersion">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 class="text-sm font-bold text-slate-700">Dispersión Espera FIFO (horas) vs. Calidad</h2>
                        <p class="text-[11px] text-slate-500">1 clic en un punto resalta el lote · Doble clic limpia la selección</p>
                    </div>
                    <div class="inline-flex rounded-lg bg-slate-100 p-1 gap-1">
                        <button id="btn-disp-separado" type="button" class="subtab-btn px-3 py-1 rounded text-xs ${modoDisp === 'separado' ? 'active font-semibold bg-white text-slate-900 shadow-sm' : 'text-slate-700'}">
                            Flácido vs. Cabeza Floja
                        </button>
                        <button id="btn-disp-fresco" type="button" class="subtab-btn px-3 py-1 rounded text-xs ${modoDisp === 'fresco' ? 'active font-semibold bg-white text-slate-900 shadow-sm' : 'text-slate-700'}">
                            Fresco y Sano %
                        </button>
                        <button id="btn-disp-combinado" type="button" class="subtab-btn px-3 py-1 rounded text-xs ${modoDisp === 'defectos' ? 'active font-semibold bg-white text-slate-900 shadow-sm' : 'text-slate-700'}">
                            Flácido + Cab. Floja
                        </button>
                    </div>
                </div>
                <div class="h-72"><canvas id="chart-dispersion-fifo"></canvas></div>
            </div>

            <div class="card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 class="text-sm font-bold text-slate-700">Monitoreo FIFO y Defectos por Lote</h2>
                        <p class="text-[11px] text-slate-500">Tiempos FIFO y cruce de defectos físicos por lote en recepción</p>
                    </div>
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
        diaSemana: p3.diaSemana,
        bloque2h: p3.bloque2h,
        loteSeleccionado: p3.loteSeleccionado,
        metricaDispersion: modoDisp
    });

    renderKpisPagina3('p3-kpis', 'p3-titular', analisis.kpis, analisis.titularResumen);

    renderMapaCalorEspera(
        'p3-mapa-calor',
        analisis.bloques2h,
        analisis.filasMapaCalor,
        { diaSemana: p3.diaSemana, bloque2h: p3.bloque2h },
        (diaIdx) => {
            onCambiarEstado((st) => {
                st.pagina3.diaSemana = st.pagina3.diaSemana === diaIdx ? null : diaIdx;
                st.pagina3.bloque2h = null;
            });
        },
        (diaIdx, bloque) => {
            onCambiarEstado((st) => {
                const mismo = st.pagina3.diaSemana === diaIdx && st.pagina3.bloque2h === bloque;
                st.pagina3.diaSemana = mismo ? null : diaIdx;
                st.pagina3.bloque2h = mismo ? null : bloque;
            });
        }
    );

    renderGraficaDispersionEspera(
        'chart-dispersion-fifo',
        analisis.dispersion,
        p3.loteSeleccionado,
        (lote) => {
            onCambiarEstado((st) => {
                st.pagina3.loteSeleccionado = st.pagina3.loteSeleccionado === lote ? null : lote;
            });
        },
        modoDisp
    );

    document.getElementById('p3-card-dispersion')?.addEventListener('dblclick', () => {
        onCambiarEstado((st) => {
            st.pagina3.loteSeleccionado = null;
            st.pagina3.diaSemana = null;
            st.pagina3.bloque2h = null;
        });
    });

    renderTablaDetalladaFIFO('p3-tabla-fifo', analisis.tablaDetallada, p3.loteSeleccionado);

    const chips = [];
    if (p3.diaSemana !== null && p3.diaSemana !== undefined) {
        const nomDia = NOMBRES_DIA[p3.diaSemana] || p3.diaSemana;
        if (p3.bloque2h !== null && p3.bloque2h !== undefined) {
            const hStr = `${String(p3.bloque2h).padStart(2, '0')}:00–${String(p3.bloque2h + 2).padStart(2, '0')}:00`;
            chips.push({ key: 'franja', label: `Franja: ${nomDia} ${hStr} ✕` });
        } else {
            chips.push({ key: 'dia', label: `Día: ${nomDia} ✕` });
        }
    }
    if (p3.loteSeleccionado) {
        chips.push({ key: 'lote', label: `Lote: ${p3.loteSeleccionado} ✕` });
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
                    if (k === 'franja' || k === 'dia') {
                        st.pagina3.diaSemana = null;
                        st.pagina3.bloque2h = null;
                    }
                    if (k === 'lote') {
                        st.pagina3.loteSeleccionado = null;
                    }
                });
            });
        });
    }

    document.getElementById('p3-filtro-turno')?.addEventListener('change', (e) => {
        const val = e.target.value;
        onCambiarEstado((st) => { st.pagina3.turno = val; });
    });

    document.getElementById('p3-filtro-flujo')?.addEventListener('change', (e) => {
        const val = e.target.value;
        onCambiarEstado((st) => { st.pagina3.flujo = val; });
    });

    document.getElementById('btn-disp-separado')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina3.metricaDispersion = 'separado'; });
    });

    document.getElementById('btn-disp-fresco')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina3.metricaDispersion = 'fresco'; });
    });

    document.getElementById('btn-disp-combinado')?.addEventListener('click', () => {
        onCambiarEstado((st) => { st.pagina3.metricaDispersion = 'defectos'; });
    });

    document.getElementById('p3-export-csv')?.addEventListener('click', () => {
        exportarFilasACSV(
            'monitoreo_fifo_omarsa.csv',
            [
                'Lote',
                'Fecha',
                'Camaronera',
                'Piscina',
                'Turno',
                'Flujo',
                'Total Recibido',
                'Espera Horas',
                'Fresco y Sano %',
                'Flácido %',
                'Cabeza Floja %',
                'Cab. Desp + Melanosis %'
            ],
            analisis.tablaDetallada.map((r) => {
                const flac = r.Calidad?.flacido_pond || 0;
                const cabFloja = r.Calidad?.cab_floja_pond || 0;
                return [
                    r.Lote,
                    r.Fecha_Display,
                    r.Camaronera,
                    r.Piscina,
                    r.Turno,
                    r.Flujo,
                    r.Total_Recibido,
                    r.Espera_Horas !== null && r.Espera_Horas !== undefined ? Number(r.Espera_Horas).toFixed(2) : '',
                    (r.Calidad?.fresco_sano_pond || 0).toFixed(1),
                    flac.toFixed(1),
                    cabFloja.toFixed(1),
                    ((r.Calidad?.cab_desprendida_pond || 0) + (r.Calidad?.melanosis_pond || 0)).toFixed(1)
                ];
            })
        );
    });
}
