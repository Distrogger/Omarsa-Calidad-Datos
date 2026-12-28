/**
 * Página 4: Control de Residuales (SO2) — Vivo en Planta vs. Camaronera.
 * Respeta filtros globales + subfiltros propios, Límite Inferior (60 ppm),
 * buscador con botón de filtro por N° de Lote, encabezados compactos, Clase B y Desv./Desc.
 */

import { escapeHtml } from '../util/texto.js';

function formatPct(val, dec = 1) {
    const num = Number(val);
    return Number.isFinite(num) ? `${num.toFixed(dec)}%` : '0.0%';
}

const RANGOS_PPM = [
    { id: '0-19',    label: '0 - 19',    min: 0,        max: 20,       color: '#16a34a', tipo: 'OPTIMO' },
    { id: '20-29',   label: '20 - 29',   min: 20,       max: 30,       color: '#16a34a', tipo: 'OPTIMO' },
    { id: '30-39',   label: '30 - 39',   min: 30,       max: 40,       color: '#16a34a', tipo: 'OPTIMO' },
    { id: '40-49',   label: '40 - 49',   min: 40,       max: 50,       color: '#16a34a', tipo: 'OPTIMO' },
    { id: '50-59',   label: '50 - 59',   min: 50,       max: 60,       color: '#16a34a', tipo: 'OPTIMO' },
    { id: '60-69',   label: '60 - 69',   min: 60,       max: 70,       color: '#f59e0b', tipo: 'OBJETIVO' },
    { id: '70-79',   label: '70 - 79',   min: 70,       max: 80,       color: '#f59e0b', tipo: 'OBJETIVO' },
    { id: '80-89',   label: '80 - 89',   min: 80,       max: 90,       color: '#dc2626', tipo: 'ALTO' },
    { id: '90-99',   label: '90 - 99',   min: 90,       max: 100,      color: '#dc2626', tipo: 'ALTO' },
    { id: '100-120', label: '100 - 120', min: 100,      max: 120.0001, color: '#dc2626', tipo: 'ALTO' },
    { id: '>120',    label: '> 120',     min: 120.0001, max: Infinity, color: '#991b1b', tipo: 'ALTO' }
];

let chartsP4 = {};
let overrideLocalRecords = null;
let overrideLocalLabel = '';

export function obtenerRangoPPM(valor) {
    for (const r of RANGOS_PPM) {
        if (valor >= r.min && valor < r.max) return r;
    }
    return RANGOS_PPM[0];
}

function destruirGraficasP4() {
    Object.values(chartsP4).forEach((ch) => {
        if (ch && typeof ch.destroy === 'function') {
            ch.destroy();
        }
    });
    chartsP4 = {};
}

function renderChartP4(canvasEl, key, config) {
    if (chartsP4[key]) {
        chartsP4[key].destroy();
    }
    if (!canvasEl || !window.Chart) return;
    chartsP4[key] = new window.Chart(canvasEl.getContext('2d'), config);
}

function parseCustomDate(dateStr) {
    if (!dateStr) return null;
    const clean = String(dateStr).trim();
    const matchDMY = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (matchDMY) {
        const [, d, m, y, hh = 0, mm = 0, ss = 0] = matchDMY;
        return new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    }
    const parsed = new Date(clean);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toISODateString(dateObj) {
    if (!dateObj) return '';
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function clasificarTipoCosecha(codigoRaw) {
    const code = (codigoRaw || '').trim().toUpperCase();
    if (code === 'CVV' || code === 'CV/SS' || code.includes('CV')) {
        return {
            categoria: 'PLANTA',
            tratamientoGlobal: 'VIVO_PLANTA',
            etiqueta: 'Vivo / Planta'
        };
    }
    if (code === 'CS') {
        return {
            categoria: 'FINCA',
            tratamientoGlobal: 'CAMARONERA',
            etiqueta: 'Camaronera (CS)'
        };
    }
    if (code === 'SS') {
        return {
            categoria: 'SS',
            tratamientoGlobal: 'CAMARONERA',
            etiqueta: 'Sin Sulfito (SS)'
        };
    }
    return {
        categoria: 'OTRO',
        tratamientoGlobal: 'NO_ESPECIFICADO',
        etiqueta: code || 'N/E'
    };
}

function parseLocalTalladoCSV(file) {
    return new Promise((resolve) => {
        if (!window.Papa || !file) {
            resolve([]);
            return;
        }
        window.Papa.parse(file, {
            header: true,
            delimiter: ';',
            skipEmptyLines: true,
            encoding: 'UTF-8',
            complete: (results) => {
                const rows = Array.isArray(results.data) ? results.data : [];
                const parsed = rows.map((row, index) => {
                    const resVal = parseFloat(String(row['Resultado'] || '').replace(',', '.'));
                    const gramVal = parseFloat(String(row['Gramaje'] || '0').replace(',', '.'));

                    const claveFechaAnalisis = Object.keys(row).find((k) =>
                        String(k)
                            .toLowerCase()
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '')
                            .includes('analisis')
                    );
                    const valFechaAnalisis = claveFechaAnalisis ? String(row[claveFechaAnalisis] || '').trim() : '';
                    const fechaTxtFinal = valFechaAnalisis || String(row['Fecha y hora de creación'] || '').trim();
                    const fechaAnalisis = parseCustomDate(fechaTxtFinal);

                    const tipoCosecha = (row['Tipo de Cosecha'] || 'Sin especificar').trim();
                    const clasif = clasificarTipoCosecha(tipoCosecha);
                    const rangoObj = Number.isNaN(resVal) ? null : obtenerRangoPPM(resVal);
                    const loteClean = String(row['Lote'] || '').trim().replace(/\.0$/, '');

                    return {
                        id: `REG-LOC-${index + 1}`,
                        Lote: loteClean || 'Sin lote',
                        placa: (row['Placa'] || '-').trim(),
                        resultado: Number.isNaN(resVal) ? null : resVal,
                        gramaje: Number.isNaN(gramVal) ? 0 : gramVal,
                        Camaronera: (row['Nombre de camaronera'] || 'Sin especificar').trim(),
                        Origen_Camaronera: 'DESCONOCIDO',
                        Tipo_Tratamiento: clasif.tratamientoGlobal,
                        piscina: (row['Piscina'] || '-').trim(),
                        logistica: (row['Tipo de logística de pesca'] || 'Sin especificar').trim(),
                        turno: (row['TurnoEnum'] || 'Sin especificar').trim(),
                        metodo: (row['Método'] || 'Sin especificar').trim(),
                        tipoCosecha,
                        categoriaProceso: clasif.categoria,
                        etiquetaProceso: clasif.etiqueta,
                        rangoId: rangoObj ? rangoObj.id : '',
                        rangoLabel: rangoObj ? rangoObj.label : '',
                        rangoTipo: rangoObj ? rangoObj.tipo : '',
                        timestamp: fechaAnalisis ? fechaAnalisis.getTime() : 0,
                        Fecha_Llegada: toISODateString(fechaAnalisis),
                        fechaTexto: fechaTxtFinal,
                        Clasificacion_Final: 'N/A',
                        Porcentajes_Procesadas: null
                    };
                }).filter((item) => item.resultado !== null);
                resolve(parsed);
            },
            error: () => resolve([])
        });
    });
}

function getFilteredDataset(baseRecords, p4, opciones = { ignorarGrupo: null, ignorarProceso: false }) {
    const fg = p4.filtroGrupo;

    return baseRecords.filter((d) => {
        if (!opciones.ignorarProceso && p4.procesoSeleccionado !== 'ALL') {
            if (d.categoriaProceso !== p4.procesoSeleccionado) return false;
        }
        if (p4.tipoCosecha !== 'ALL' && d.tipoCosecha !== p4.tipoCosecha) return false;
        if (p4.metodo !== 'ALL' && d.metodo !== p4.metodo) return false;
        if (p4.turno !== 'ALL' && d.turno !== p4.turno) return false;
        if (p4.logistica !== 'ALL' && d.logistica !== p4.logistica) return false;

        if (p4.busquedaLote && !String(d.Lote).toLowerCase().includes(p4.busquedaLote)) return false;

        if (opciones.ignorarGrupo !== 'fecha' && fg.fecha && d.Fecha_Llegada !== fg.fecha) return false;
        if (opciones.ignorarGrupo !== 'camaronera' && fg.camaronera && d.Camaronera !== fg.camaronera) return false;
        if (opciones.ignorarGrupo !== 'metodoTurno') {
            if (fg.metodo && d.metodo !== fg.metodo) return false;
            if (fg.turno && d.turno !== fg.turno) return false;
        }
        if (opciones.ignorarGrupo !== 'rango' && fg.rangoId && d.rangoId !== fg.rangoId) return false;

        return true;
    });
}

function aplicarFiltrosGlobalesALocales(records, estadoGlobal, consolidadoMap) {
    const { fechaDesde, fechaHasta, origenCamaronera, camaronera, tipoTratamiento, clase } = estadoGlobal;
    return records
        .map((r) => {
            const loteCons = consolidadoMap.get(r.Lote);
            return {
                ...r,
                Camaronera: loteCons ? loteCons.Camaronera : r.Camaronera,
                Origen_Camaronera: loteCons ? loteCons.Origen_Camaronera : r.Origen_Camaronera,
                Fecha_Llegada: r.Fecha_Llegada || (loteCons ? loteCons.Fecha_Llegada : ''),
                Clasificacion_Final: loteCons ? loteCons.Clasificacion_Final : 'N/A',
                Porcentajes_Procesadas: loteCons ? loteCons.Porcentajes_Procesadas : null
            };
        })
        .filter((item) => {
            if (fechaDesde && (!item.Fecha_Llegada || item.Fecha_Llegada < fechaDesde)) return false;
            if (fechaHasta && (!item.Fecha_Llegada || item.Fecha_Llegada > fechaHasta)) return false;
            if (origenCamaronera && origenCamaronera !== 'TODAS' && item.Origen_Camaronera !== origenCamaronera) return false;
            if (camaronera && camaronera !== 'TODAS' && item.Camaronera !== camaronera) return false;
            if (tipoTratamiento && tipoTratamiento !== 'TODOS' && item.Tipo_Tratamiento !== tipoTratamiento) return false;
            if (clase && clase !== 'TODAS' && item.Clasificacion_Final !== clase) return false;
            return true;
        });
}

export function renderPagina4(containerEl, filtrados, estado, onActualizarEstado) {
    if (!containerEl) return;

    const p4 = estado.pagina4;
    const consolidadoMap = new Map();
    (filtrados.consolidadoFiltrado || []).forEach((l) => consolidadoMap.set(l.Lote, l));

    const baseRecords = overrideLocalRecords
        ? aplicarFiltrosGlobalesALocales(overrideLocalRecords, estado.global, consolidadoMap)
        : (filtrados.talladoFiltrado || []);

    const sourceLabel = overrideLocalRecords
        ? `${overrideLocalLabel} | ${baseRecords.length.toLocaleString()} registros en filtro global`
        : `Archivo conectado: OMICCMI0001_TblPlantaAnalisisDetalle.csv | ${baseRecords.length.toLocaleString()} registros en filtro global`;

    const opcionesSelect = (campo) => {
        const set = new Set(baseRecords.map((d) => d[campo]).filter(Boolean));
        if (p4[campo] && p4[campo] !== 'ALL') set.add(p4[campo]);
        return Array.from(set).sort((a, b) => String(a).localeCompare(String(b), 'es'));
    };

    const optTipoCosecha = opcionesSelect('tipoCosecha');
    const optMetodo = opcionesSelect('metodo');
    const optTurno = opcionesSelect('turno');
    const optLogistica = opcionesSelect('logistica');

    const threshold = parseFloat(p4.limiteAlerta) || 80;
    const lowerThreshold = (p4.limiteInferior !== undefined && p4.limiteInferior !== null && !Number.isNaN(parseFloat(p4.limiteInferior)))
        ? parseFloat(p4.limiteInferior)
        : 60;

    const datosFiltrados = getFilteredDataset(baseRecords, p4);
    const datosBaseComparativos = getFilteredDataset(baseRecords, p4, { ignorarProceso: true });

    const datosParaKPIs = p4.itemSeleccionado
        ? datosFiltrados.filter((d) => d.id === p4.itemSeleccionado)
        : datosFiltrados;

    // KPIs
    const total = datosParaKPIs.length;
    const lotesUnicos = new Set(datosParaKPIs.map((d) => d.Lote).filter(Boolean)).size;

    const arrPlanta = datosBaseComparativos.filter((d) => d.categoriaProceso === 'PLANTA').map((d) => d.resultado);
    const arrFinca = datosBaseComparativos.filter((d) => d.categoriaProceso === 'FINCA').map((d) => d.resultado);

    const avgPlanta = arrPlanta.length ? (arrPlanta.reduce((a, b) => a + b, 0) / arrPlanta.length) : 0;
    const avgFinca = arrFinca.length ? (arrFinca.reduce((a, b) => a + b, 0) / arrFinca.length) : 0;

    const enRango60_80 = total > 0 ? datosParaKPIs.filter((d) => d.rangoTipo === 'OBJETIVO').length : 0;
    const pctRango60_80 = total > 0 ? (enRango60_80 / total) * 100 : 0;

    const alertas = total > 0 ? datosParaKPIs.filter((d) => d.resultado > threshold).length : 0;
    const pctAlertas = total > 0 ? (alertas / total) * 100 : 0;

    // Chips
    const fg = p4.filtroGrupo;
    const chips = [];
    if (p4.itemSeleccionado) {
        chips.push(`<div class="p4-chip alert-chip" data-chip="item">Lote: ${escapeHtml(p4.loteSeleccionado)} (${escapeHtml(p4.itemSeleccionado)}) <span>✕</span></div>`);
    }
    if (p4.busquedaLote) {
        chips.push(`<div class="p4-chip" data-chip="busquedaLote">Filtro Lote: "${escapeHtml(p4.busquedaLote)}" <span>✕</span></div>`);
    }
    if (fg.fecha) {
        chips.push(`<div class="p4-chip" data-chip="fecha">Fecha: ${escapeHtml(fg.fecha)} <span>✕</span></div>`);
    }
    if (fg.camaronera) {
        chips.push(`<div class="p4-chip" data-chip="camaronera">Camaronera: ${escapeHtml(fg.camaronera)} <span>✕</span></div>`);
    }
    if (fg.metodo || fg.turno) {
        chips.push(`<div class="p4-chip" data-chip="metodoTurno">${escapeHtml(fg.metodo || '')} ${fg.turno ? '• ' + escapeHtml(fg.turno) : ''} <span>✕</span></div>`);
    }
    if (fg.rangoId) {
        chips.push(`<div class="p4-chip alert-chip" data-chip="rango">Rango: ${escapeHtml(fg.rangoId)} ppm <span>✕</span></div>`);
    }

    // Tabla
    let filasTabla = [...datosFiltrados];
    if (p4.loteSeleccionado) {
        filasTabla = filasTabla.filter((r) => r.Lote === p4.loteSeleccionado);
    }

    filasTabla.sort((a, b) => {
        if (p4.ordenTabla === 'RES_DESC') return b.resultado - a.resultado;
        if (p4.ordenTabla === 'RES_ASC') return a.resultado - b.resultado;
        if (p4.ordenTabla === 'LOTE_ASC') return String(a.Lote).localeCompare(String(b.Lote));
        return b.timestamp - a.timestamp;
    });

    const totalFilas = filasTabla.length;
    const totalPaginas = Math.max(1, Math.ceil(totalFilas / p4.tamanoPagina));
    const paginaSegura = Math.min(Math.max(1, p4.paginaActual), totalPaginas);
    const inicio = (paginaSegura - 1) * p4.tamanoPagina;
    const fin = inicio + p4.tamanoPagina;
    const paginaFilas = filasTabla.slice(inicio, fin);

    const filasHtml = paginaFilas.length === 0
        ? `<tr><td colspan="19" class="p4-status-msg">No hay lotes que coincidan con los filtros seleccionados.</td></tr>`
        : paginaFilas.map((r) => {
            const isSelectedRow = r.id === p4.itemSeleccionado;

            let procBadgeClass = 'p4-badge-ss';
            if (r.categoriaProceso === 'PLANTA') procBadgeClass = 'p4-badge-planta';
            if (r.categoriaProceso === 'FINCA') procBadgeClass = 'p4-badge-finca';

            let estadoBadgeClass = 'p4-badge-ok';
            let estadoTexto = 'Óptimo';
            if (r.rangoTipo === 'OBJETIVO') {
                estadoBadgeClass = 'p4-badge-warn';
                estadoTexto = 'Obj. (60-80)';
            } else if (r.resultado > threshold || r.rangoTipo === 'ALTO') {
                estadoBadgeClass = 'p4-badge-high';
                estadoTexto = 'Fuera Ópt.';
            }

            const pcts = r.Porcentajes_Procesadas;
            const celdaPct = (val, colorClass) => {
                if (!pcts) return '<span class="text-slate-400">-</span>';
                return `<span class="font-semibold ${colorClass}">${formatPct(val, 1)}</span>`;
            };

            return `
                <tr class="${isSelectedRow ? 'p4-row-highlighted' : ''} text-[11px]">
                    <td class="px-2 py-1.5 whitespace-nowrap">${escapeHtml(r.fechaTexto)}</td>
                    <td class="px-2 py-1.5 whitespace-nowrap"><strong>${escapeHtml(r.Lote)}</strong></td>
                    <td class="px-2 py-1.5 whitespace-nowrap"><span class="p4-badge ${procBadgeClass}">${escapeHtml(r.etiquetaProceso)}</span></td>
                    <td class="px-2 py-1.5 whitespace-nowrap"><strong>${escapeHtml(r.tipoCosecha)}</strong></td>
                    <td class="px-2 py-1.5">
                        <div class="leading-tight whitespace-normal break-words max-w-[145px] min-w-[110px] line-clamp-2" title="${escapeHtml(r.Camaronera)}">${escapeHtml(r.Camaronera)}</div>
                    </td>
                    <td class="px-2 py-1.5 whitespace-nowrap">${escapeHtml(r.piscina)}</td>
                    <td class="px-2 py-1.5 whitespace-nowrap">${escapeHtml(r.placa)}</td>
                    <td class="px-2 py-1.5 whitespace-nowrap">${r.gramaje}</td>
                    <td class="px-2 py-1.5 whitespace-nowrap">${escapeHtml(r.metodo)}</td>
                    <td class="px-2 py-1.5 whitespace-nowrap">${escapeHtml(r.turno)}</td>
                    <td class="px-2 py-1.5 whitespace-nowrap">${escapeHtml(r.rangoLabel)}</td>
                    <td class="px-2 py-1.5 whitespace-nowrap"><strong>${r.resultado.toFixed(2)}</strong></td>
                    <td class="px-2 py-1.5 whitespace-nowrap"><span class="p4-badge ${estadoBadgeClass}">${estadoTexto}</span></td>
                    <td class="px-2 py-1.5 text-right whitespace-nowrap">${celdaPct(pcts?.A, 'text-emerald-700')}</td>
                    <td class="px-2 py-1.5 text-right whitespace-nowrap">${celdaPct(pcts?.B, 'text-amber-600')}</td>
                    <td class="px-2 py-1.5 text-right whitespace-nowrap">${celdaPct(pcts?.C, 'text-rose-700')}</td>
                    <td class="px-2 py-1.5 text-right whitespace-nowrap">${celdaPct(pcts?.D, 'text-indigo-700')}</td>
                    <td class="px-2 py-1.5 text-right whitespace-nowrap">${celdaPct(pcts?.ColaRechazo, 'text-slate-700')}</td>
                    <td class="px-2 py-1.5 text-right whitespace-nowrap">${celdaPct(pcts?.NoAsignado, 'text-slate-500')}</td>
                </tr>
            `;
        }).join('');

    containerEl.innerHTML = `
        <div id="modulo-p4-residuales">
            <div class="p4-header">
                <div>
                    <h2>Control de Residuales (SO₂): Vivo en Planta vs. Camaronera</h2>
                    <p>${escapeHtml(sourceLabel)}</p>
                </div>
                <div class="p4-upload-box">
                    <label for="p4-csvFileInput" style="font-size: 0.78rem; font-weight: 600;">Cargar otro CSV (;):</label>
                    <input type="file" id="p4-csvFileInput" accept=".csv">
                </div>
            </div>

            <div class="p4-process-tabs">
                <button type="button" class="p4-tab-btn ${p4.procesoSeleccionado === 'ALL' ? 'active' : ''}" data-proc="ALL">Todos los Lotes</button>
                <button type="button" class="p4-tab-btn ${p4.procesoSeleccionado === 'PLANTA' ? 'active' : ''}" data-proc="PLANTA">Vivo / Tratado en Planta (CVV, CV/SS)</button>
                <button type="button" class="p4-tab-btn ${p4.procesoSeleccionado === 'FINCA' ? 'active' : ''}" data-proc="FINCA">Tratado en Camaronera (CS)</button>
                <button type="button" class="p4-tab-btn ${p4.procesoSeleccionado === 'SS' ? 'active' : ''}" data-proc="SS">Sin Sulfito (SS)</button>
            </div>

            <div id="p4-activeChipsBar" class="p4-chips-bar ${chips.length === 0 ? 'empty' : ''}">
                ${chips.length === 0
                    ? `<span class="p4-chips-label">Interacción cruzada:</span>
                       <span style="font-size: 0.78rem; color: var(--p4-text-muted);">Haz clic en cualquier barra o punto de las gráficas para filtrar (doble clic para limpiar).</span>`
                    : `<span class="p4-chips-label">Filtros activos:</span> ${chips.join('')}`
                }
            </div>

            <div class="p4-filters-panel">
                <div class="p4-filter-group">
                    <label>Tipo Cosecha</label>
                    <select id="p4-filterTipoCosecha">
                        <option value="ALL">Todos</option>
                        ${optTipoCosecha.map((v) => `<option value="${escapeHtml(v)}" ${v === p4.tipoCosecha ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}
                    </select>
                </div>
                <div class="p4-filter-group">
                    <label>Método</label>
                    <select id="p4-filterMetodo">
                        <option value="ALL">Todos</option>
                        ${optMetodo.map((v) => `<option value="${escapeHtml(v)}" ${v === p4.metodo ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}
                    </select>
                </div>
                <div class="p4-filter-group">
                    <label>Turno</label>
                    <select id="p4-filterTurno">
                        <option value="ALL">Todos</option>
                        ${optTurno.map((v) => `<option value="${escapeHtml(v)}" ${v === p4.turno ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}
                    </select>
                </div>
                <div class="p4-filter-group">
                    <label>Logística</label>
                    <select id="p4-filterLogistica">
                        <option value="ALL">Todas</option>
                        ${optLogistica.map((v) => `<option value="${escapeHtml(v)}" ${v === p4.logistica ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}
                    </select>
                </div>
                <div class="p4-filter-group">
                    <label>Límite Inferior (ppm)</label>
                    <input type="number" id="p4-limitLowerThreshold" value="${lowerThreshold}" step="5">
                </div>
                <div class="p4-filter-group">
                    <label>Límite Alerta (ppm)</label>
                    <input type="number" id="p4-limitThreshold" value="${threshold}" step="5">
                </div>
                <button type="button" id="p4-btnResetAll" class="p4-btn-reset">Restaurar Subfiltros P4</button>
            </div>

            <div class="p4-kpi-grid">
                <div class="p4-kpi-card">
                    <div class="p4-kpi-title">Muestras en Vista Actual</div>
                    <div class="p4-kpi-value">${total.toLocaleString()}</div>
                    <div class="p4-kpi-sub">${lotesUnicos.toLocaleString()} lotes únicos</div>
                </div>
                <div class="p4-kpi-card planta">
                    <div class="p4-kpi-title">Promedio Vivo / Planta (CVV)</div>
                    <div class="p4-kpi-value">${avgPlanta.toFixed(2)}</div>
                    <div class="p4-kpi-sub">${arrPlanta.length.toLocaleString()} muestras (CVV / CV/SS)</div>
                </div>
                <div class="p4-kpi-card finca">
                    <div class="p4-kpi-title">Promedio Camaronera (CS)</div>
                    <div class="p4-kpi-value">${avgFinca.toFixed(2)}</div>
                    <div class="p4-kpi-sub">${arrFinca.length.toLocaleString()} muestras (CS)</div>
                </div>
                <div class="p4-kpi-card warn">
                    <div class="p4-kpi-title">Incidencia Rango 60–80 ppm</div>
                    <div class="p4-kpi-value">${pctRango60_80.toFixed(1)}%</div>
                    <div class="p4-kpi-sub">${enRango60_80.toLocaleString()} muestras en rango objetivo</div>
                </div>
                <div class="p4-kpi-card">
                    <div class="p4-kpi-title">% Sobre ${threshold} ppm (Fuera Óptimo)</div>
                    <div class="p4-kpi-value">${pctAlertas.toFixed(1)}%</div>
                    <div class="p4-kpi-sub">${alertas.toLocaleString()} muestras &gt; ${threshold} ppm</div>
                </div>
            </div>

            <div class="p4-charts-grid">
                <div class="p4-chart-card p4-col-12">
                    <div class="p4-chart-header">
                        <h3>Evolución Temporal: Tratado en Camaronera (CS) vs. Vivo / Tratado en Planta (CVV)</h3>
                        <span class="p4-chart-hint">Clic en un día para filtrar • Doble clic para limpiar</span>
                    </div>
                    <div class="p4-chart-container tall">
                        <canvas id="p4-chartTimeline"></canvas>
                    </div>
                </div>

                <div class="p4-chart-card p4-col-6">
                    <div class="p4-chart-header">
                        <h3>Top 10 Camaroneras por Residual Promedio</h3>
                        <span class="p4-chart-hint">Clic en barra para filtrar</span>
                    </div>
                    <div class="p4-chart-container">
                        <canvas id="p4-chartCamaroneras"></canvas>
                    </div>
                </div>

                <div class="p4-chart-card p4-col-6">
                    <div class="p4-chart-header">
                        <h3>Comparativa por Método Analítico y Turno</h3>
                        <span class="p4-chart-hint">Clic en barra para filtrar</span>
                    </div>
                    <div class="p4-chart-container">
                        <canvas id="p4-chartMetodoTurno"></canvas>
                    </div>
                </div>

                <div class="p4-chart-card p4-col-12">
                    <div class="p4-chart-header">
                        <h3>Dispersión: Gramaje vs. Resultado Residual</h3>
                        <span class="p4-chart-hint">Clic en punto para resaltar muestra/lote</span>
                    </div>
                    <div class="p4-chart-container tall">
                        <canvas id="p4-chartScatter"></canvas>
                    </div>
                </div>

<div class="p4-chart-card p4-col-12">
                    <div class="p4-chart-header">
                        <h3>Incidencia Porcentual de Residuales por Rango (PPM)</h3>
                        <span class="p4-chart-hint">Clic en barra para filtrar por rango</span>
                    </div>
                    <div class="p4-range-legend">
                        <span class="p4-legend-item"><span class="p4-legend-dot" style="background:#16a34a;"></span> Óptimo (&lt; 60 ppm)</span>
                        <span class="p4-legend-item"><span class="p4-legend-dot" style="background:#f59e0b;"></span> Objetivo (60–79 ppm)</span>
                        <span class="p4-legend-item"><span class="p4-legend-dot" style="background:#dc2626;"></span> Fuera Óptimo (&gt; 79 ppm)</span>
                    </div>
                    <div class="p4-chart-container tall">
                        <canvas id="p4-chartRangosPPM"></canvas>
                    </div>
                </div>
            </div>

            <div class="p4-table-card">
                <div class="p4-table-toolbar">
                    <h3>Detalle de Lotes y Categorías (${totalFilas.toLocaleString()} registros)</h3>
                    <div class="p4-table-controls">
                        <div class="flex items-center gap-1.5">
                            <input type="text" id="p4-filterLoteInput" value="${escapeHtml(p4.busquedaLote)}" placeholder="N° de Lote...">
                            <button type="button" id="p4-btnBuscarLote" class="px-3 py-1.5 text-xs font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 transition">
                                <i class="fa-solid fa-magnifying-glass mr-1"></i>Buscar
                            </button>
                            ${p4.busquedaLote ? `
                                <button type="button" id="p4-btnLimpiarLote" class="px-2.5 py-1.5 text-xs font-semibold bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition" title="Limpiar filtro de lote">✕</button>
                            ` : ''}
                        </div>
                        <select id="p4-tableSortSelect">
                            <option value="FECHA_DESC" ${p4.ordenTabla === 'FECHA_DESC' ? 'selected' : ''}>Ordenar: Fecha más reciente</option>
                            <option value="RES_DESC" ${p4.ordenTabla === 'RES_DESC' ? 'selected' : ''}>Ordenar: Mayor Residual</option>
                            <option value="RES_ASC" ${p4.ordenTabla === 'RES_ASC' ? 'selected' : ''}>Ordenar: Menor Residual</option>
                            <option value="LOTE_ASC" ${p4.ordenTabla === 'LOTE_ASC' ? 'selected' : ''}>Ordenar: Lote (A-Z)</option>
                        </select>
                        <select id="p4-pageSizeSelect">
                            <option value="25" ${p4.tamanoPagina === 25 ? 'selected' : ''}>25 filas</option>
                            <option value="50" ${p4.tamanoPagina === 50 ? 'selected' : ''}>50 filas</option>
                            <option value="100" ${p4.tamanoPagina === 100 ? 'selected' : ''}>100 filas</option>
                            <option value="500" ${p4.tamanoPagina === 500 ? 'selected' : ''}>500 filas</option>
                        </select>
                    </div>
                </div>

                <div class="p4-table-wrapper">
                    <table>
                        <thead>
                            <tr class="text-[10px] uppercase leading-tight">
                                <th class="px-2 py-2 whitespace-nowrap">Fecha Análisis</th>
                                <th class="px-2 py-2 whitespace-nowrap">Lote</th>
                                <th class="px-2 py-2 whitespace-nowrap">Origen</th>
                                <th class="px-2 py-2 whitespace-nowrap">Cosecha</th>
                                <th class="px-2 py-2">Camaronera</th>
                                <th class="px-2 py-2 whitespace-nowrap">Pisc.</th>
                                <th class="px-2 py-2 whitespace-nowrap">Placa</th>
                                <th class="px-2 py-2 whitespace-nowrap">Gram.</th>
                                <th class="px-2 py-2 whitespace-nowrap">Método</th>
                                <th class="px-2 py-2 whitespace-nowrap">Turno</th>
                                <th class="px-2 py-2 whitespace-nowrap">Rango</th>
                                <th class="px-2 py-2 whitespace-nowrap">PPM</th>
                                <th class="px-2 py-2 whitespace-nowrap">Estado</th>
                                <th class="px-2 py-2 text-right whitespace-nowrap">% Clase A</th>
                                <th class="px-2 py-2 text-right whitespace-nowrap">% Clase B</th>
                                <th class="px-2 py-2 text-right whitespace-nowrap">% Clase C</th>
                                <th class="px-2 py-2 text-right whitespace-nowrap">% Clase D</th>
                                <th class="px-2 py-2 text-right whitespace-nowrap">% Cola/Rech</th>
                                <th class="px-2 py-2 text-right whitespace-nowrap">Desv./Desc.</th>
                            </tr>
                        </thead>
                        <tbody>${filasHtml}</tbody>
                    </table>
                </div>

                <div class="p4-pagination-bar">
                    <span>${totalFilas === 0
                        ? 'Mostrando 0 de 0 registros'
                        : `Mostrando ${inicio + 1} - ${Math.min(fin, totalFilas)} de ${totalFilas.toLocaleString()} registros (Página ${paginaSegura} de ${totalPaginas})`}
                    </span>
                    <div class="p4-page-buttons">
                        <button type="button" class="p4-btn-page" id="p4-btnPrevPage" ${paginaSegura <= 1 ? 'disabled' : ''}>← Anterior</button>
                        <button type="button" class="p4-btn-page" id="p4-btnNextPage" ${paginaSegura >= totalPaginas ? 'disabled' : ''}>Siguiente →</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    renderizarGraficasPagina4(baseRecords, datosFiltrados, p4, threshold, lowerThreshold, onActualizarEstado);

    containerEl.querySelectorAll('.p4-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const proc = btn.dataset.proc;
            onActualizarEstado((st) => {
                st.pagina4.procesoSeleccionado = proc;
                st.pagina4.paginaActual = 1;
            });
        });
    });

    containerEl.querySelectorAll('.p4-chip').forEach((chipEl) => {
        chipEl.addEventListener('click', () => {
            const tipo = chipEl.dataset.chip;
            onActualizarEstado((st) => {
                if (tipo === 'item') {
                    st.pagina4.itemSeleccionado = null;
                    st.pagina4.loteSeleccionado = null;
                } else if (tipo === 'busquedaLote') {
                    st.pagina4.busquedaLote = '';
                } else if (tipo === 'fecha') {
                    st.pagina4.filtroGrupo.fecha = null;
                } else if (tipo === 'camaronera') {
                    st.pagina4.filtroGrupo.camaronera = null;
                } else if (tipo === 'metodoTurno') {
                    st.pagina4.filtroGrupo.metodo = null;
                    st.pagina4.filtroGrupo.turno = null;
                } else if (tipo === 'rango') {
                    st.pagina4.filtroGrupo.rangoId = null;
                }
                st.pagina4.paginaActual = 1;
            });
        });
    });

    const bindSelect = (id, key, isNum = false, defaultNum = 80) => {
        document.getElementById(id)?.addEventListener('change', (e) => {
            const parsed = parseFloat(e.target.value);
            const val = isNum ? (Number.isNaN(parsed) ? defaultNum : parsed) : e.target.value;
            onActualizarEstado((st) => {
                st.pagina4[key] = val;
                st.pagina4.paginaActual = 1;
            });
        });
    };

    bindSelect('p4-filterTipoCosecha', 'tipoCosecha');
    bindSelect('p4-filterMetodo', 'metodo');
    bindSelect('p4-filterTurno', 'turno');
    bindSelect('p4-filterLogistica', 'logistica');
    bindSelect('p4-limitLowerThreshold', 'limiteInferior', true, 60);
    bindSelect('p4-limitThreshold', 'limiteAlerta', true, 80);

    const ejecutarBusquedaLoteP4 = () => {
        const val = (document.getElementById('p4-filterLoteInput')?.value || '').trim().toLowerCase();
        onActualizarEstado((st) => {
            st.pagina4.busquedaLote = val;
            st.pagina4.paginaActual = 1;
        });
    };

    document.getElementById('p4-btnBuscarLote')?.addEventListener('click', ejecutarBusquedaLoteP4);

    document.getElementById('p4-filterLoteInput')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            ejecutarBusquedaLoteP4();
        }
    });

    document.getElementById('p4-btnLimpiarLote')?.addEventListener('click', () => {
        onActualizarEstado((st) => {
            st.pagina4.busquedaLote = '';
            st.pagina4.loteSeleccionado = null;
            st.pagina4.itemSeleccionado = null;
            st.pagina4.paginaActual = 1;
        });
    });

    document.getElementById('p4-tableSortSelect')?.addEventListener('change', (e) => {
        const val = e.target.value;
        onActualizarEstado((st) => {
            st.pagina4.ordenTabla = val;
            st.pagina4.paginaActual = 1;
        });
    });

    document.getElementById('p4-pageSizeSelect')?.addEventListener('change', (e) => {
        const val = Number(e.target.value) || 50;
        onActualizarEstado((st) => {
            st.pagina4.tamanoPagina = val;
            st.pagina4.paginaActual = 1;
        });
    });

    document.getElementById('p4-btnPrevPage')?.addEventListener('click', () => {
        onActualizarEstado((st) => {
            st.pagina4.paginaActual = Math.max(1, st.pagina4.paginaActual - 1);
        });
    });

    document.getElementById('p4-btnNextPage')?.addEventListener('click', () => {
        onActualizarEstado((st) => {
            st.pagina4.paginaActual = Math.min(totalPaginas, st.pagina4.paginaActual + 1);
        });
    });

    document.getElementById('p4-btnResetAll')?.addEventListener('click', () => {
        onActualizarEstado((st) => {
            st.pagina4.procesoSeleccionado = 'ALL';
            st.pagina4.tipoCosecha = 'ALL';
            st.pagina4.metodo = 'ALL';
            st.pagina4.turno = 'ALL';
            st.pagina4.logistica = 'ALL';
            st.pagina4.limiteInferior = 60;
            st.pagina4.limiteAlerta = 80;
            st.pagina4.busquedaLote = '';
            st.pagina4.itemSeleccionado = null;
            st.pagina4.loteSeleccionado = null;
            st.pagina4.filtroGrupo = { fecha: null, camaronera: null, metodo: null, turno: null, rangoId: null };
            st.pagina4.paginaActual = 1;
        });
    });

    document.getElementById('p4-csvFileInput')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const parsed = await parseLocalTalladoCSV(file);
        overrideLocalRecords = parsed;
        overrideLocalLabel = `Archivo local P4: ${file.name}`;
        onActualizarEstado((st) => {
            st.pagina4.paginaActual = 1;
        });
    });

    const limpiarSeleccionCruzada = () => {
        onActualizarEstado((st) => {
            st.pagina4.itemSeleccionado = null;
            st.pagina4.loteSeleccionado = null;
            st.pagina4.filtroGrupo = { fecha: null, camaronera: null, metodo: null, turno: null, rangoId: null };
            st.pagina4.paginaActual = 1;
        });
    };

    ['p4-chartTimeline', 'p4-chartCamaroneras', 'p4-chartMetodoTurno', 'p4-chartScatter', 'p4-chartRangosPPM'].forEach((id) => {
        document.getElementById(id)?.addEventListener('dblclick', limpiarSeleccionCruzada);
    });
}

function renderizarGraficasPagina4(baseRecords, datosFiltrados, p4, threshold, lowerThreshold, onActualizarEstado) {
    destruirGraficasP4();

    // 1. Evolución Temporal
    const datosTimeline = getFilteredDataset(baseRecords, p4, { ignorarGrupo: 'fecha' });
    const sortedDates = [...new Set(datosTimeline.map((d) => d.Fecha_Llegada).filter(Boolean))].sort();

    const calcSerieDiaria = (filtroFn) => sortedDates.map((dt) => {
        const sub = datosTimeline.filter((d) => d.Fecha_Llegada === dt && filtroFn(d));
        return sub.length ? Number((sub.reduce((a, b) => a + b.resultado, 0) / sub.length).toFixed(2)) : null;
    });

    const datasetsTimeline = [];
    if (p4.procesoSeleccionado === 'ALL' || p4.procesoSeleccionado === 'FINCA') {
        datasetsTimeline.push({
            label: 'Tratado en Camaronera (CS)',
            data: calcSerieDiaria((d) => d.categoriaProceso === 'FINCA'),
            borderColor: '#0284c7',
            backgroundColor: 'rgba(2, 132, 199, 0.1)',
            spanGaps: true,
            tension: 0.3,
            borderWidth: 2.5
        });
    }
    if (p4.procesoSeleccionado === 'ALL' || p4.procesoSeleccionado === 'PLANTA') {
        datasetsTimeline.push({
            label: 'Vivo / Tratado en Planta (CVV)',
            data: calcSerieDiaria((d) => d.categoriaProceso === 'PLANTA'),
            borderColor: '#7c3aed',
            backgroundColor: 'rgba(124, 58, 237, 0.1)',
            spanGaps: true,
            tension: 0.3,
            borderWidth: 2.5
        });
    }
    if (p4.procesoSeleccionado === 'SS') {
        datasetsTimeline.push({
            label: 'Sin Sulfito (SS)',
            data: calcSerieDiaria((d) => d.categoriaProceso === 'SS'),
            borderColor: '#16a34a',
            spanGaps: true,
            tension: 0.3,
            borderWidth: 2.5
        });
    }
    datasetsTimeline.push({
        label: `Límite Inferior (${lowerThreshold} ppm)`,
        data: sortedDates.map(() => lowerThreshold),
        borderColor: '#16a34a',
        pointRadius: 0,
        borderDash: [5, 5],
        borderWidth: 1.5
    });
    datasetsTimeline.push({
        label: `Límite Alerta (${threshold} ppm)`,
        data: sortedDates.map(() => threshold),
        borderColor: '#dc2626',
        pointRadius: 0,
        borderDash: [5, 5],
        borderWidth: 1.5
    });

    renderChartP4(document.getElementById('p4-chartTimeline'), 'timeline', {
        type: 'line',
        data: { labels: sortedDates, datasets: datasetsTimeline },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                datalabels: { display: false }
            },
            onClick: (_evt, elements) => {
                if (!elements.length) return;
                const fechaClic = sortedDates[elements[0].index];
                onActualizarEstado((st) => {
                    st.pagina4.filtroGrupo.fecha = (st.pagina4.filtroGrupo.fecha === fechaClic) ? null : fechaClic;
                    st.pagina4.paginaActual = 1;
                });
            }
        }
    });

    // 2. Top 10 Camaroneras
    const datosCam = getFilteredDataset(baseRecords, p4, { ignorarGrupo: 'camaronera' });
    const byCam = {};
    datosCam.forEach((d) => {
        if (!byCam[d.Camaronera]) byCam[d.Camaronera] = [];
        byCam[d.Camaronera].push(d.resultado);
    });
    const camRanking = Object.entries(byCam)
        .map(([name, arr]) => ({ name, avg: arr.reduce((a, b) => a + b, 0) / arr.length, count: arr.length }))
        .sort((a, b) => b.avg - a.avg)
        .slice(0, 10);

    const camColors = camRanking.map((c) => {
        if (!p4.filtroGrupo.camaronera) return '#0284c7';
        return c.name === p4.filtroGrupo.camaronera ? '#dc2626' : '#cbd5e1';
    });

    renderChartP4(document.getElementById('p4-chartCamaroneras'), 'camaroneras', {
        type: 'bar',
        data: {
            labels: camRanking.map((c) => `${c.name} (n=${c.count})`),
            datasets: [{
                label: 'Residual Promedio',
                data: camRanking.map((c) => Number(c.avg.toFixed(2))),
                backgroundColor: camColors,
                borderRadius: 5
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                datalabels: {
                    display: true,
                    anchor: 'end',
                    align: 'right',
                    color: '#1e293b',
                    font: { size: 10, weight: 'bold' },
                    formatter: (v) => v.toFixed(1)
                }
            },
            scales: {
                x: { grace: '15%' }
            },
            onClick: (_evt, elements) => {
                if (!elements.length) return;
                const camNombre = camRanking[elements[0].index].name;
                onActualizarEstado((st) => {
                    st.pagina4.filtroGrupo.camaronera = (st.pagina4.filtroGrupo.camaronera === camNombre) ? null : camNombre;
                    st.pagina4.paginaActual = 1;
                });
            }
        }
    });

    // 3. Método y Turno
    const datosMet = getFilteredDataset(baseRecords, p4, { ignorarGrupo: 'metodoTurno' });
    const metodos = [...new Set(datosMet.map((d) => d.metodo))];
    const turnos = [...new Set(datosMet.map((d) => d.turno))];
    const baseColors = ['#0f4c81', '#0284c7', '#f59e0b', '#16a34a'];

    const datasetsTurno = turnos.map((t, idx) => ({
        label: t,
        data: metodos.map((m) => {
            const sub = datosMet.filter((d) => d.metodo === m && d.turno === t);
            return sub.length ? Number((sub.reduce((a, b) => a + b.resultado, 0) / sub.length).toFixed(2)) : 0;
        }),
        backgroundColor: metodos.map((m) => {
            const selM = p4.filtroGrupo.metodo;
            const selT = p4.filtroGrupo.turno;
            if (!selM && !selT) return baseColors[idx % baseColors.length];
            return (selM === m && selT === t) ? '#dc2626' : '#cbd5e1';
        }),
        borderRadius: 4
    }));

    renderChartP4(document.getElementById('p4-chartMetodoTurno'), 'metodoTurno', {
        type: 'bar',
        data: { labels: metodos, datasets: datasetsTurno },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                datalabels: { display: false }
            },
            onClick: (_evt, elements) => {
                if (!elements.length) return;
                const elHit = elements[0];
                const mClic = metodos[elHit.index];
                const tClic = turnos[elHit.datasetIndex];
                onActualizarEstado((st) => {
                    const yaActivo = (st.pagina4.filtroGrupo.metodo === mClic && st.pagina4.filtroGrupo.turno === tClic);
                    st.pagina4.filtroGrupo.metodo = yaActivo ? null : mClic;
                    st.pagina4.filtroGrupo.turno = yaActivo ? null : tClic;
                    st.pagina4.paginaActual = 1;
                });
            }
        }
    });

    // 4. Dispersión Gramaje vs Residual
    const scatterPoints = datosFiltrados
        .filter((d) => d.gramaje > 0 && d.gramaje <= 100)
        .map((d) => ({
            x: d.gramaje,
            y: d.resultado,
            id: d.id,
            lote: d.Lote,
            proceso: d.etiquetaProceso,
            cat: d.categoriaProceso
        }));

    const hasSelectedItem = Boolean(p4.itemSeleccionado);
    const scatterBgColors = scatterPoints.map((pt) => {
        if (hasSelectedItem) return pt.id === p4.itemSeleccionado ? '#dc2626' : '#cbd5e1';
        return pt.cat === 'PLANTA' ? 'rgba(124, 58, 237, 0.65)' : 'rgba(2, 132, 199, 0.55)';
    });
    const scatterRadii = scatterPoints.map((pt) => (!hasSelectedItem ? 4 : (pt.id === p4.itemSeleccionado ? 8 : 3)));

    renderChartP4(document.getElementById('p4-chartScatter'), 'scatter', {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Muestras (Morado: Planta | Azul: Camaronera)',
                data: scatterPoints,
                backgroundColor: scatterBgColors,
                borderColor: scatterBgColors,
                pointRadius: scatterRadii,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                datalabels: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const pt = ctx.raw;
                            return `Lote: ${pt.lote} (${pt.proceso}) | Gramaje: ${pt.x}g | Residual: ${pt.y}`;
                        }
                    }
                }
            },
            scales: {
                x: { title: { display: true, text: 'Gramaje (g)' } },
                y: { title: { display: true, text: 'Resultado Residual' } }
            },
            onClick: (_evt, elements) => {
                if (!elements.length) return;
                const pt = scatterPoints[elements[0].index];
                onActualizarEstado((st) => {
                    if (st.pagina4.itemSeleccionado === pt.id) {
                        st.pagina4.itemSeleccionado = null;
                        st.pagina4.loteSeleccionado = null;
                    } else {
                        st.pagina4.itemSeleccionado = pt.id;
                        st.pagina4.loteSeleccionado = pt.lote;
                    }
                    st.pagina4.paginaActual = 1;
                });
            }
        }
    });

    // 5. Incidencia Porcentual por Rangos PPM
    const datosRango = getFilteredDataset(baseRecords, p4, { ignorarGrupo: 'rango' });
    const totalMuestrasRango = datosRango.length;

    const conteosPorRango = RANGOS_PPM.map((r) => {
        const count = datosRango.filter((d) => d.rangoId === r.id).length;
        const pct = totalMuestrasRango > 0 ? (count / totalMuestrasRango) * 100 : 0;
        return { ...r, count, pct };
    });

    const rangoBarColors = conteosPorRango.map((r) => {
        if (!p4.filtroGrupo.rangoId) return r.color;
        return r.id === p4.filtroGrupo.rangoId ? r.color : '#cbd5e1';
    });

    const rangoBorderColors = conteosPorRango.map((r) => {
        if (r.id === p4.filtroGrupo.rangoId) return '#0f172a';
        if (r.tipo === 'OBJETIVO') return '#b45309';
        return 'transparent';
    });

    renderChartP4(document.getElementById('p4-chartRangosPPM'), 'rangos', {
        type: 'bar',
        data: {
            labels: conteosPorRango.map((r) => r.label),
            datasets: [{
                label: '% de Incidencia',
                data: conteosPorRango.map((r) => Number(r.pct.toFixed(2))),
                backgroundColor: rangoBarColors,
                borderColor: rangoBorderColors,
                borderWidth: 2,
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                datalabels: {
                    display: true,
                    anchor: 'end',
                    align: 'top',
                    color: '#1e293b',
                    font: { size: 10, weight: 'bold' },
                    formatter: (v) => (v > 0 ? `${v.toFixed(1)}%` : '')
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const item = conteosPorRango[ctx.dataIndex];
                            return ` ${item.pct.toFixed(1)}% (${item.count.toLocaleString()} muestras)`;
                        }
                    }
                }
            },
            scales: {
                x: { title: { display: true, text: 'Rango de Residual (ppm)' } },
                y: {
                    beginAtZero: true,
                    grace: '15%',
                    title: { display: true, text: '% de Muestras' },
                    ticks: { callback: (val) => `${val}%` }
                }
            },
            onClick: (_evt, elements) => {
                if (!elements.length) return;
                const rangoClic = conteosPorRango[elements[0].index].id;
                onActualizarEstado((st) => {
                    st.pagina4.filtroGrupo.rangoId = (st.pagina4.filtroGrupo.rangoId === rangoClic) ? null : rangoClic;
                    st.pagina4.paginaActual = 1;
                });
            }
        }
    });
}
