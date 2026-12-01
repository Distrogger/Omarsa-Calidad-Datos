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
    // Por defecto separamos Flácido y Cabeza Floja; 'defectos' queda disponible si se solicita explícitamente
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

    // Chips activos de filtros cruzados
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
```[cite: 43]

---

### 2. `js/agregaciones/sabores.js` actualizado

```javascript
/**
 * Cálculos puros para la Página 2: Sabores y Combustible.
 */

function aNumero(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (val === null || val === undefined) return 0;
    const limpio = String(val).replace(/,/g, '.').replace(/%/g, '').trim();
    const n = parseFloat(limpio);
    return Number.isFinite(n) ? n : 0;
}

function sumarSubcolumnasSabor(raw, prefijo, parte = 'entero') {
    if (!raw || typeof raw !== 'object') return 0;
    const intensidades = ['muy leve', 'leve', 'fuerte'];
    return intensidades.reduce((acc, int) => {
        const claveExacta = `Sabor ${prefijo} ${parte} ${int} %`;
        if (claveExacta in raw) return acc + aNumero(raw[claveExacta]);

        const objetivo = `sabor ${prefijo} ${parte} ${int} %`;
        for (const k of Object.keys(raw)) {
            if (k.replace(/\s+/g, ' ').trim().toLowerCase() === objetivo) {
                return acc + aNumero(raw[k]);
            }
        }
        return acc;
    }, 0);
}

function extraerMetricasSaborLote(l) {
    const sab = l.Sabores || {};
    const raw = l._rawSabor || sab._raw || sab;

    const tieneCombPond = typeof sab.combustible_pond === 'number';
    const tieneTierraPond = typeof sab.tierra_pond === 'number';
    const tieneChocloPond = typeof sab.choclo_pond === 'number';
    const tieneManglePond = typeof sab.mangle_pond === 'number';
    const tieneGallinazaPond = typeof sab.gallinaza_pond === 'number';

    const otrosEntero =
        sumarSubcolumnasSabor(raw, 'otros', 'entero') ||
        aNumero(raw['Sabor otros entero muy leve %']) +
        aNumero(raw['Sabor otros entero leve %']) +
        aNumero(raw['Sabor otros entero fuerte %']);

    const combEnteroCalculado =
        sumarSubcolumnasSabor(raw, 'combustible', 'entero') + otrosEntero;

    const combColaCalculado =
        sumarSubcolumnasSabor(raw, 'combustible', 'cola') +
        sumarSubcolumnasSabor(raw, 'otros', 'cola');

    const tierraCalculado = sumarSubcolumnasSabor(raw, 'tierra', 'entero');
    const chocloCalculado = sumarSubcolumnasSabor(raw, 'choclo', 'entero');
    const mangleCalculado = sumarSubcolumnasSabor(raw, 'mangle', 'entero');
    const gallinazaCalculado = sumarSubcolumnasSabor(raw, 'gallinaza', 'entero');

    const caracteristico =
        typeof sab.caracteristico_pond === 'number'
            ? sab.caracteristico_pond
            : aNumero(raw['Sabor caracteristico %']);

    const caracteristicoCola =
        typeof sab.caracteristico_cola_pond === 'number'
            ? sab.caracteristico_cola_pond
            : aNumero(raw['Sabor caracteristico cola %']);

    const combustible = tieneCombPond && sab.combustible_pond > 0
        ? sab.combustible_pond
        : (combEnteroCalculado > 0 ? combEnteroCalculado : (sab.combustible_pond || 0));

    const combustibleCola = sab.combustible_cola_pond > 0
        ? sab.combustible_cola_pond
        : combColaCalculado;

    const tierra = tieneTierraPond && sab.tierra_pond > 0
        ? sab.tierra_pond
        : (tierraCalculado > 0 ? tierraCalculado : (sab.tierra_pond || 0));

    const choclo = tieneChocloPond && sab.choclo_pond > 0
        ? sab.choclo_pond
        : (chocloCalculado > 0 ? chocloCalculado : (sab.choclo_pond || 0));

    const mangle = tieneManglePond && sab.mangle_pond > 0
        ? sab.mangle_pond
        : (mangleCalculado > 0 ? mangleCalculado : (sab.mangle_pond || 0));

    const gallinaza = tieneGallinazaPond && sab.gallinaza_pond > 0
        ? sab.gallinaza_pond
        : (gallinazaCalculado > 0 ? gallinazaCalculado : (sab.gallinaza_pond || 0));

    const lbsMuestra =
        aNumero(sab.lbs_muestra) > 0
            ? aNumero(sab.lbs_muestra)
            : (aNumero(raw['Libras recibidas total']) > 0
                ? aNumero(raw['Libras recibidas total'])
                : (aNumero(raw['Libras recibidas']) > 0
                    ? aNumero(raw['Libras recibidas'])
                    : aNumero(l.Libras_Recibidas)));

    return {
        lbsMuestra,
        caracteristico,
        caracteristicoCola,
        combustible,
        combustibleCola,
        tierra,
        choclo,
        mangle,
        gallinaza
    };
}

function clasificarEstadoSabor(item) {
    if (item.combustiblePct >= 1.0) {
        return { estado: 'Crítico Combustible', nivel: 'critico' };
    }
    if (item.combustiblePct > 0 || item.combustibleColaPct > 0) {
        return { estado: 'Alerta Combustible', nivel: 'alerta' };
    }
    const atipicos = item.tierraPct + item.chocloPct + item.manglePct + item.gallinazaPct;
    if (atipicos > 5) {
        return { estado: 'Desviación Sabor', nivel: 'alerta' };
    }
    if (item.caracteristicoPct < 60 && item.caracteristicoColaPct > 0) {
        return { estado: 'Solo Descabezado', nivel: 'neutro' };
    }
    return { estado: 'Óptimo', nivel: 'optimo' };
}

export function calcularAnalisisSabores(lotesFiltrados, opciones = {}) {
    const { camaroneraSeleccionada = null, modoTendencia = 'atipicos' } = opciones;

    let pondCarNum = 0, pondCarDen = 0;
    let pondCombNum = 0, pondCombDen = 0;
    let pondTierraNum = 0, pondTierraDen = 0;
    let pondChocloNum = 0, pondChocloDen = 0;
    let pondMangleNum = 0, pondMangleDen = 0;
    let pondGallinazaNum = 0, pondGallinazaDen = 0;
    let librasTotales = 0;

    const porCamaronera = new Map();
    const porFecha = new Map();

    (lotesFiltrados || []).forEach((l) => {
        const m = extraerMetricasSaborLote(l);
        const lbsBase = m.lbsMuestra;
        if (lbsBase <= 0) return;

        const car = m.caracteristico;
        const carCola = m.caracteristicoCola;
        const comb = m.combustible;
        const combCola = m.combustibleCola;
        const tierra = m.tierra;
        const choclo = m.choclo;
        const mangle = m.mangle;
        const gallinaza = m.gallinaza;

        if (l.Camaronera && l.Camaronera !== 'Desconocida') {
            if (!porCamaronera.has(l.Camaronera)) {
                porCamaronera.set(l.Camaronera, {
                    camaronera: l.Camaronera,
                    lbs: 0,
                    carSum: 0,
                    carColaSum: 0,
                    combSum: 0,
                    combColaSum: 0,
                    tierraSum: 0,
                    chocloSum: 0,
                    mangleSum: 0,
                    gallinazaSum: 0
                });
            }
            const cItem = porCamaronera.get(l.Camaronera);
            cItem.lbs += lbsBase;
            cItem.carSum += car * lbsBase;
            cItem.carColaSum += carCola * lbsBase;
            cItem.combSum += comb * lbsBase;
            cItem.combColaSum += combCola * lbsBase;
            cItem.tierraSum += tierra * lbsBase;
            cItem.chocloSum += choclo * lbsBase;
            cItem.mangleSum += mangle * lbsBase;
            cItem.gallinazaSum += gallinaza * lbsBase;
        }

        if (!camaroneraSeleccionada || l.Camaronera === camaroneraSeleccionada) {
            librasTotales += lbsBase;
            pondCarNum += car * lbsBase;
            pondCarDen += lbsBase;
            pondCombNum += comb * lbsBase;
            pondCombDen += lbsBase;
            pondTierraNum += tierra * lbsBase;
            pondTierraDen += lbsBase;
            pondChocloNum += choclo * lbsBase;
            pondChocloDen += lbsBase;
            pondMangleNum += mangle * lbsBase;
            pondMangleDen += lbsBase;
            pondGallinazaNum += gallinaza * lbsBase;
            pondGallinazaDen += lbsBase;

            if (l.Fecha_Llegada) {
                if (!porFecha.has(l.Fecha_Llegada)) {
                    porFecha.set(l.Fecha_Llegada, {
                        fecha: l.Fecha_Llegada,
                        lbs: 0,
                        tierraSum: 0,
                        combSum: 0,
                        chocloSum: 0,
                        mangleSum: 0,
                        gallinazaSum: 0
                    });
                }
                const fItem = porFecha.get(l.Fecha_Llegada);
                fItem.lbs += lbsBase;
                fItem.tierraSum += tierra * lbsBase;
                fItem.combSum += comb * lbsBase;
                fItem.chocloSum += choclo * lbsBase;
                fItem.mangleSum += mangle * lbsBase;
                fItem.gallinazaSum += gallinaza * lbsBase;
            }
        }
    });

    const caracteristicoPct = pondCarDen > 0 ? pondCarNum / pondCarDen : 0;
    const combustiblePct = pondCombDen > 0 ? pondCombNum / pondCombDen : 0;
    const tierraPct = pondTierraDen > 0 ? pondTierraNum / pondTierraDen : 0;
    const chocloPct = pondChocloDen > 0 ? pondChocloNum / pondChocloDen : 0;
    const manglePct = pondMangleDen > 0 ? pondMangleNum / pondMangleDen : 0;
    const gallinazaPct = pondGallinazaDen > 0 ? pondGallinazaNum / pondGallinazaDen : 0;
    const atipicosTotalPct = chocloPct + manglePct + gallinazaPct;

    const ranking = Array.from(porCamaronera.values())
        .map((c) => {
            const row = {
                camaronera: c.camaronera,
                libras: c.lbs,
                caracteristicoPct: c.lbs > 0 ? c.carSum / c.lbs : 0,
                caracteristicoColaPct: c.lbs > 0 ? c.carColaSum / c.lbs : 0,
                combustiblePct: c.lbs > 0 ? c.combSum / c.lbs : 0,
                combustibleColaPct: c.lbs > 0 ? c.combColaSum / c.lbs : 0,
                tierraPct: c.lbs > 0 ? c.tierraSum / c.lbs : 0,
                chocloPct: c.lbs > 0 ? c.chocloSum / c.lbs : 0,
                manglePct: c.lbs > 0 ? c.mangleSum / c.lbs : 0,
                gallinazaPct: c.lbs > 0 ? c.gallinazaSum / c.lbs : 0
            };
            row.estadoInfo = clasificarEstadoSabor(row);
            return row;
        })
        .sort((a, b) => b.combustiblePct - a.combustiblePct || b.caracteristicoPct - a.caracteristicoPct);

    const topCombustible = [...ranking]
        .filter((r) => r.combustiblePct > 0)
        .slice(0, 10);

    const fechasOrdenadas = Array.from(porFecha.values()).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const tendencia = {
        labels: fechasOrdenadas.map((f) => f.fecha),
        series: modoTendencia === 'combustible'
            ? [
                {
                    label: 'Combustible Entero (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.combSum / f.lbs : 0))
                }
            ]
            : [
                {
                    label: 'Tierra Total (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.tierraSum / f.lbs : 0))
                },
                {
                    label: 'Choclo (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.chocloSum / f.lbs : 0))
                },
                {
                    label: 'Mangle (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.mangleSum / f.lbs : 0))
                },
                {
                    label: 'Gallinaza (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.gallinazaSum / f.lbs : 0))
                }
            ]
    };

    return {
        librasTotales,
        kpis: {
            caracteristicoPct,
            combustiblePct,
            tierraPct,
            atipicosTotalPct
        },
        dona: {
            labels: ['Sabor Característico', 'Combustible', 'Tierra', 'Choclo', 'Mangle', 'Gallinaza'],
            valores: [caracteristicoPct, combustiblePct, tierraPct, chocloPct, manglePct, gallinazaPct]
        },
        topCombustible,
        tendencia,
        ranking
    };
}
```[cite: 44]

---

### ¿Qué más habría que revisar si al subirlos aún falta algo?

* **`js/render/graficas.js` (`renderGraficaDispersionEspera`):** asegúrate de que al recibir `analisis.dispersion` y el modo (`'separado'`), dibuje **dos datasets distintos** (uno para `% Flácido` y otro para `% Cabeza Floja`) en vez de sumar ambos en uno solo, y que al hacer clic en un punto pase `pt.lote` al callback[cite: 43].
* **`js/render/tablas.js` (`renderTablaDetalladaFIFO`):** verifica que la tabla de **Monitoreo FIFO y Defectos por Lote** muestre todas las columnas de recepción y defectos que esperas (`Lote`, `Camaronera`, `Piscina`, `Fecha`, `Turno`, `Flujo`, `Total Recibido`, `Espera`, `% Fresco y Sano`, `% Flácido`, `% Cab. Floja`, `% Cab. Desp.`, `% Melanosis`) y que resalte la fila cuando `loteSeleccionado` coincida[cite: 43].
* **`js/datos/consolidado.js`:** revisa que `Sabores` se adjunte al objeto del lote por `Lote` (sin perder filas cuando el separador del CSV es `;` o cuando el lote tiene espacios/ceros a la izquierda)[cite: 44].

Sube estos dos archivos a `js/paginas/pagina3.js` y `js/agregaciones/sabores.js`, espera el deploy y dime si ya se separan bien las series o si quieres que revisemos `js/render/graficas.js` y `js/render/tablas.js`.
