/**
 * Renderizado de tablas, mapa de calor FIFO, exportación CSV y escape de celdas.
 */

import { escapeHtml } from '../util/texto.js';
import { formatearPorcentaje, formatearLibras, formatearHorasMinutos } from '../util/numeros.js';
import { PALETA_COLORES } from '../config.js';

export function exportarFilasACSV(nombreArchivo, headers, rows) {
    const escaparCelda = (v) => {
        const s = v === undefined || v === null ? '' : v.toString();
        return `"${s.replace(/"/g, '""')}"`;
    };
    const lineas = [
        headers.map(escaparCelda).join(';'),
        ...rows.map((r) => r.map(escaparCelda).join(';'))
    ];
    const blob = new Blob(['\uFEFF' + lineas.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', nombreArchivo);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

export function renderTablaMatriz(containerId, filas) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!filas || filas.length === 0) {
        el.innerHTML = `
            <div class="p-6 text-center text-sm text-slate-500">
                No hay lotes que coincidan con los filtros o búsqueda actuales.
            </div>
        `;
        return;
    }

    const cuerpo = filas.map((f) => `
        <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs">
            <td class="px-3 py-2 font-semibold text-slate-800">${escapeHtml(f.lote)}</td>
            <td class="px-3 py-2 text-slate-600">${escapeHtml(f.fecha)}</td>
            <td class="px-3 py-2 text-slate-800">${escapeHtml(f.camaronera)}</td>
            <td class="px-3 py-2 text-slate-600">${escapeHtml(f.piscina)}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.frescoSanoPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.flacidoPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.cabFlojaPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.melanosisPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.tierraPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.combustiblePct, 2))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.bomlPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.bolPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.bofPct, 1))}</td>
            <td class="px-3 py-2 text-right font-semibold text-emerald-700">${escapeHtml(formatearPorcentaje(f.pctA, 1))}</td>
            <td class="px-3 py-2 text-right font-semibold text-amber-700">${escapeHtml(formatearPorcentaje(f.pctTalla, 1))}</td>
            <td class="px-3 py-2 text-right font-semibold text-rose-700">${escapeHtml(formatearPorcentaje(f.pctC, 1))}</td>
            <td class="px-3 py-2 text-right font-semibold text-indigo-700">${escapeHtml(formatearPorcentaje(f.pctD, 1))}</td>
            <td class="px-3 py-2 text-right font-semibold text-slate-700">${escapeHtml(formatearPorcentaje(f.pctColaRechazo, 1))}</td>
            <td class="px-3 py-2 text-right text-slate-500">${escapeHtml(formatearPorcentaje(f.pctNoAsignado, 1))}</td>
        </tr>
    `).join('');

    el.innerHTML = `
        <div class="table-container">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="text-[11px] uppercase">
                        <th class="px-3 py-2.5">Lote</th>
                        <th class="px-3 py-2.5">Fecha</th>
                        <th class="px-3 py-2.5">Camaronera</th>
                        <th class="px-3 py-2.5">Piscina</th>
                        <th class="px-3 py-2.5 text-right">Fresco %</th>
                        <th class="px-3 py-2.5 text-right">Flácido %</th>
                        <th class="px-3 py-2.5 text-right">Cab. Floja %</th>
                        <th class="px-3 py-2.5 text-right">Melanosis %</th>
                        <th class="px-3 py-2.5 text-right">Tierra %</th>
                        <th class="px-3 py-2.5 text-right">Combust. %</th>
                        <th class="px-3 py-2.5 text-right">BOML %</th>
                        <th class="px-3 py-2.5 text-right">BOL %</th>
                        <th class="px-3 py-2.5 text-right">BOF %</th>
                        <th class="px-3 py-2.5 text-right">% Clase A<br><span class="text-[9px] font-normal text-slate-300">(% sobre Libras Procesadas)</span></th>
                        <th class="px-3 py-2.5 text-right">% Talla<br><span class="text-[9px] font-normal text-slate-300">(% sobre Libras Procesadas)</span></th>
                        <th class="px-3 py-2.5 text-right">% Clase C<br><span class="text-[9px] font-normal text-slate-300">(% sobre Libras Procesadas)</span></th>
                        <th class="px-3 py-2.5 text-right">% Clase D<br><span class="text-[9px] font-normal text-slate-300">(% sobre Libras Procesadas)</span></th>
                        <th class="px-3 py-2.5 text-right">% Cola/Rechazo<br><span class="text-[9px] font-normal text-slate-300">(% sobre Libras Procesadas)</span></th>
                        <th class="px-3 py-2.5 text-right">No asignado<br><span class="text-[9px] font-normal text-slate-300">(% sobre Libras Procesadas)</span></th>
                    </tr>
                </thead>
                <tbody>${cuerpo}</tbody>
            </table>
        </div>
    `;
}

export function renderTablaRankingCamaroneras(containerId, filas, camaroneraResaltada, onSelectRow) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!filas || filas.length === 0) {
        el.innerHTML = `<div class="p-6 text-center text-sm text-slate-500">Sin datos de camaroneras para el filtro seleccionado.</div>`;
        return;
    }

    const badgeClasses = {
        emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        amber: 'bg-amber-100 text-amber-800 border-amber-300',
        red: 'bg-rose-100 text-rose-800 border-rose-300'
    };

    const cuerpo = filas.map((f, idx) => {
        const selectedClass = camaroneraResaltada === f.camaronera ? 'row-selected' : '';
        const bClass = badgeClasses[f.semaforo.color] || badgeClasses.amber;

        return `
            <tr data-camaronera="${escapeHtml(f.camaronera)}" class="ranking-row cursor-pointer border-b border-slate-100 hover:bg-slate-50 text-xs ${selectedClass}">
                <td class="px-3 py-2 font-bold text-slate-500">${idx + 1}</td>
                <td class="px-3 py-2 font-semibold text-slate-800">${escapeHtml(f.camaronera)}</td>
                <td class="px-3 py-2 text-center">
                    <span class="px-2 py-0.5 rounded-full border text-[11px] font-semibold ${bClass}">
                        ${escapeHtml(f.semaforo.estado)}
                    </span>
                </td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearLibras(f.librasProcesadas))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.frescoSanoPct, 1))}</td>
                <td class="px-3 py-2 text-right font-semibold text-emerald-700">${escapeHtml(formatearPorcentaje(f.pctA, 1))}</td>
                <td class="px-3 py-2 text-right text-amber-700">${escapeHtml(formatearPorcentaje(f.pctTalla, 1))}</td>
                <td class="px-3 py-2 text-right text-rose-700">${escapeHtml(formatearPorcentaje(f.pctC, 1))}</td>
                <td class="px-3 py-2 text-right text-indigo-700">${escapeHtml(formatearPorcentaje(f.pctD, 1))}</td>
                <td class="px-3 py-2 text-right text-slate-700">${escapeHtml(formatearPorcentaje(f.pctRechazo, 1))}</td>
                <td class="px-3 py-2 w-40">
                    <div class="comp-bar" title="Composición: Clase A, Talla, C, D, Rechazo">
                        <div class="comp-seg" style="width:${Math.max(0, f.pctA)}%; background:${PALETA_COLORES.claseA}"></div>
                        <div class="comp-seg" style="width:${Math.max(0, f.pctTalla)}%; background:${PALETA_COLORES.claseB}"></div>
                        <div class="comp-seg" style="width:${Math.max(0, f.pctC)}%; background:${PALETA_COLORES.claseC}"></div>
                        <div class="comp-seg" style="width:${Math.max(0, f.pctD)}%; background:${PALETA_COLORES.claseD}"></div>
                        <div class="comp-seg" style="width:${Math.max(0, f.pctRechazo)}%; background:${PALETA_COLORES.rechazo}"></div>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    el.innerHTML = `
        <div class="table-container">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="text-[11px] uppercase">
                        <th class="px-3 py-2.5">#</th>
                        <th class="px-3 py-2.5">Camaronera / Proveedor</th>
                        <th class="px-3 py-2.5 text-center">Semáforo</th>
                        <th class="px-3 py-2.5 text-right">Libras Proc.</th>
                        <th class="px-3 py-2.5 text-right">% Fresco y Sano</th>
                        <th class="px-3 py-2.5 text-right">% Clase A</th>
                        <th class="px-3 py-2.5 text-right">% Talla</th>
                        <th class="px-3 py-2.5 text-right">% Clase C</th>
                        <th class="px-3 py-2.5 text-right">% Clase D</th>
                        <th class="px-3 py-2.5 text-right">% Rechazo (Cola)</th>
                        <th class="px-3 py-2.5">Composición</th>
                    </tr>
                </thead>
                <tbody>${cuerpo}</tbody>
            </table>
        </div>
    `;

    el.querySelectorAll('.ranking-row').forEach((tr) => {
        tr.addEventListener('click', () => {
            const cam = tr.getAttribute('data-camaronera');
            if (cam && typeof onSelectRow === 'function') {
                onSelectRow(cam);
            }
        });
    });
}

export function renderTablaRankingSabores(containerId, filas, camaroneraResaltada, onSelectRow) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!filas || filas.length === 0) {
        el.innerHTML = `<div class="p-6 text-center text-sm text-slate-500">Sin datos de sabores para el filtro seleccionado.</div>`;
        return;
    }

    const nivelEstilos = {
        critico: 'bg-rose-100 text-rose-800 border-rose-300',
        alerta: 'bg-amber-100 text-amber-800 border-amber-300',
        neutro: 'bg-slate-100 text-slate-700 border-slate-300',
        optimo: 'bg-emerald-100 text-emerald-800 border-emerald-300'
    };

    const cuerpo = filas.map((f) => {
        const sel = camaroneraResaltada === f.camaronera ? 'row-selected' : '';
        const estClass = nivelEstilos[f.estadoInfo.nivel] || nivelEstilos.neutro;
        return `
            <tr data-camaronera="${escapeHtml(f.camaronera)}" class="sabor-row cursor-pointer border-b border-slate-100 hover:bg-slate-50 text-xs ${sel}">
                <td class="px-3 py-2 font-semibold text-slate-800">${escapeHtml(f.camaronera)}</td>
                <td class="px-3 py-2 text-center">
                    <span class="px-2 py-0.5 rounded-full border text-[11px] font-semibold ${estClass}">
                        ${escapeHtml(f.estadoInfo.estado)}
                    </span>
                </td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearLibras(f.libras))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.caracteristicoPct, 1))}</td>
                <td class="px-3 py-2 text-right font-semibold text-indigo-700">${escapeHtml(formatearPorcentaje(f.combustiblePct, 2))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.tierraPct, 1))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.chocloPct, 1))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.manglePct, 1))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.gallinazaPct, 1))}</td>
            </tr>
        `;
    }).join('');

    el.innerHTML = `
        <div class="table-container">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="text-[11px] uppercase">
                        <th class="px-3 py-2.5">Camaronera</th>
                        <th class="px-3 py-2.5 text-center">Estado</th>
                        <th class="px-3 py-2.5 text-right">Libras</th>
                        <th class="px-3 py-2.5 text-right">Característico %</th>
                        <th class="px-3 py-2.5 text-right">Combustible %</th>
                        <th class="px-3 py-2.5 text-right">Tierra %</th>
                        <th class="px-3 py-2.5 text-right">Choclo %</th>
                        <th class="px-3 py-2.5 text-right">Mangle %</th>
                        <th class="px-3 py-2.5 text-right">Gallinaza %</th>
                    </tr>
                </thead>
                <tbody>${cuerpo}</tbody>
            </table>
        </div>
    `;

    el.querySelectorAll('.sabor-row').forEach((tr) => {
        tr.addEventListener('click', () => {
            const cam = tr.getAttribute('data-camaronera');
            if (cam && typeof onSelectRow === 'function') {
                onSelectRow(cam);
            }
        });
    });
}

export function renderMapaCalorEspera(containerId, bloques2h, filasMapa, seleccion, onSelectDia, onSelectCelda) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!filasMapa || filasMapa.length === 0) {
        el.innerHTML = `<div class="p-6 text-center text-sm text-slate-500">Sin registros horarios suficientes para construir el mapa de calor.</div>`;
        return;
    }

    const headersHtml = `
        <div class="text-[11px] font-bold text-slate-500 px-2 py-1">Día</div>
        ${bloques2h.map((h) => `
            <div class="text-[11px] font-bold text-slate-500 text-center py-1">
                ${String(h).padStart(2, '0')}-${String(h + 2).padStart(2, '0')}
            </div>
        `).join('')}
    `;

    const bodyHtml = filasMapa.map((fila) => {
        const diaSel = seleccion.diaSemana === fila.diaIdx ? 'bg-sky-100 text-sky-900 font-bold rounded' : 'text-slate-700 font-semibold';
        const diaBtn = `<button type="button" data-dia="${fila.diaIdx}" class="hm-dia-btn w-full text-left px-2 py-1.5 text-xs ${diaSel}">${escapeHtml(fila.diaNombre)}</button>`;

        const celdasHtml = fila.celdas.map((c) => {
            if (c.numLotes === 0) {
                return `<div class="heatmap-cell bg-slate-50 text-slate-300 cursor-default">-</div>`;
            }

            let bgStyle = 'background-color: #e2e8f0; color: #1e293b;';
            if (c.muestraBaja) {
                bgStyle = 'background-color: #e2e8f0; color: #475569;';
            } else if (c.esCritica) {
                bgStyle = 'background-color: #fee2e2; color: #991b1b; border-color: #f87171;';
            } else if (c.esperaProm !== null) {
                const intensity = Math.min(1, Math.max(0.15, c.esperaProm / 8));
                const alpha = (0.18 + intensity * 0.55).toFixed(2);
                bgStyle = `background-color: rgba(2, 132, 199, ${alpha}); color: ${intensity > 0.55 ? '#ffffff' : '#0f172a'};`;
            }

            const isSelected = seleccion.diaSemana === c.diaIdx && seleccion.bloque2h === c.bloque2h;
            const selClass = isSelected ? 'selected' : '';
            const textoPrincipal = c.muestraBaja
                ? `${c.esperaProm !== null ? c.esperaProm.toFixed(1) + 'h' : '-'}<br><span class="text-[10px]">muestra baja</span>`
                : `${c.esperaProm !== null ? c.esperaProm.toFixed(1) + 'h' : '-'}<br><span class="text-[10px]">${c.numLotes} lotes</span>`;

            const titleTooltip = `${c.diaNombre} ${c.etiquetaBloque} | Espera prom: ${c.esperaProm !== null ? c.esperaProm.toFixed(1) + ' h' : '-'} | Lotes: ${c.numLotes} | Libras: ${formatearLibras(c.libras)} | Fresco y Sano: ${c.frescoProm.toFixed(1)}% | Flácido+Cab.Floja: ${c.flacFlojaProm.toFixed(1)}%`;

            return `
                <div data-dia="${c.diaIdx}" data-bloque="${c.bloque2h}" title="${escapeHtml(titleTooltip)}" class="hm-celda heatmap-cell ${selClass}" style="${bgStyle}">
                    ${textoPrincipal}
                </div>
            `;
        }).join('');

        return diaBtn + celdasHtml;
    }).join('');

    el.innerHTML = `<div class="overflow-x-auto"><div class="heatmap-grid">${headersHtml}${bodyHtml}</div></div>`;

    el.querySelectorAll('.hm-dia-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const d = parseInt(btn.getAttribute('data-dia'), 10);
            if (!Number.isNaN(d) && typeof onSelectDia === 'function') {
                onSelectDia(d);
            }
        });
    });

    el.querySelectorAll('.hm-celda').forEach((cell) => {
        cell.addEventListener('click', () => {
            const d = parseInt(cell.getAttribute('data-dia'), 10);
            const b = parseInt(cell.getAttribute('data-bloque'), 10);
            if (!Number.isNaN(d) && !Number.isNaN(b) && typeof onSelectCelda === 'function') {
                onSelectCelda(d, b);
            }
        });
    });
}

export function renderTablaDetalladaFIFO(containerId, filas, loteSeleccionado) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!filas || filas.length === 0) {
        el.innerHTML = `<div class="p-6 text-center text-sm text-slate-500">No hay lotes de recepción que coincidan con los filtros actuales.</div>`;
        return;
    }

    const cuerpo = filas.map((r) => {
        const sel = loteSeleccionado === r.Lote ? 'row-selected' : '';
        const defFlacFloja = (r.Calidad?.flacido_pond || 0) + (r.Calidad?.cab_floja_pond || 0);
        const defDespMel = (r.Calidad?.cab_desprendida_pond || 0) + (r.Calidad?.melanosis_pond || 0);
        return `
            <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs ${sel}">
                <td class="px-3 py-2 font-semibold text-slate-800">${escapeHtml(r.Lote)}</td>
                <td class="px-3 py-2 text-slate-600">${escapeHtml(r.Fecha_Display)}</td>
                <td class="px-3 py-2 text-slate-800">${escapeHtml(r.Camaronera)}</td>
                <td class="px-3 py-2 text-slate-600">${escapeHtml(r.Piscina)}</td>
                <td class="px-3 py-2 text-center">${escapeHtml(r.Turno)}</td>
                <td class="px-3 py-2 text-center">${escapeHtml(r.Flujo)}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearLibras(r.Total_Recibido))}</td>
                <td class="px-3 py-2 text-right font-semibold text-sky-800">${escapeHtml(formatearHorasMinutos(r.Espera_Horas))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(r.Calidad?.fresco_sano_pond || 0, 1))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(defFlacFloja, 1))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(defDespMel, 1))}</td>
            </tr>
        `;
    }).join('');

    el.innerHTML = `
        <div class="table-container">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="text-[11px] uppercase">
                        <th class="px-3 py-2.5">Lote</th>
                        <th class="px-3 py-2.5">Fecha</th>
                        <th class="px-3 py-2.5">Camaronera</th>
                        <th class="px-3 py-2.5">Piscina</th>
                        <th class="px-3 py-2.5 text-center">Turno</th>
                        <th class="px-3 py-2.5 text-center">Flujo</th>
                        <th class="px-3 py-2.5 text-right">Total Recibido</th>
                        <th class="px-3 py-2.5 text-right">Espera FIFO</th>
                        <th class="px-3 py-2.5 text-right">Fresco y Sano %</th>
                        <th class="px-3 py-2.5 text-right">Flácido+Cab.Floja %</th>
                        <th class="px-3 py-2.5 text-right">Cab.Desp+Melanosis %</th>
                    </tr>
                </thead>
                <tbody>${cuerpo}</tbody>
            </table>
        </div>
    `;
}
