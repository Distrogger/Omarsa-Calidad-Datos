/**
 * Renderizado de tablas, exportación CSV y escape de celdas.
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
            <td class="px-3 py-2 text-right font-mono text-slate-700">${escapeHtml(formatearLibras(f.librasRecibidas))}</td>
            <td class="px-3 py-2 text-right font-semibold text-emerald-700">${escapeHtml(formatearPorcentaje(f.frescoSanoPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.flacidoPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.cabFlojaPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.hepatopancreasPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.cabezaNaranjaPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.mudadoPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.ataqueBactPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.branquiasOscurasPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.tierraPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.chocloPct, 1))}</td>
            <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(f.combustiblePct, 2))}</td>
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
            <table class="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                    <tr class="text-[11px] uppercase">
                        <th class="px-3 py-2.5">Lote</th>
                        <th class="px-3 py-2.5">Fecha</th>
                        <th class="px-3 py-2.5">Camaronera</th>
                        <th class="px-3 py-2.5">Piscina</th>
                        <th class="px-3 py-2.5 text-right">Libras Recibidas</th>
                        <th class="px-3 py-2.5 text-right">% Fresco Sano</th>
                        <th class="px-3 py-2.5 text-right">Flácido %</th>
                        <th class="px-3 py-2.5 text-right">Cab. Floja %</th>
                        <th class="px-3 py-2.5 text-right">Hepatopáncreas Rev. %</th>
                        <th class="px-3 py-2.5 text-right">Cabeza Naranja %</th>
                        <th class="px-3 py-2.5 text-right">Muda %</th>
                        <th class="px-3 py-2.5 text-right">Ataque Bact. %</th>
                        <th class="px-3 py-2.5 text-right">Branquias Oscuras %</th>
                        <th class="px-3 py-2.5 text-right">Tierra %</th>
                        <th class="px-3 py-2.5 text-right">Sabor Choclo %</th>
                        <th class="px-3 py-2.5 text-right">Combust. %</th>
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

export function renderTablaDetalladaFIFO(containerId, filas, loteSeleccionado) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!filas || filas.length === 0) {
        el.innerHTML = `<div class="p-6 text-center text-sm text-slate-500">No hay lotes de recepción que coincidan con los filtros actuales.</div>`;
        return;
    }

    const cuerpo = filas.map((r) => {
        const sel = loteSeleccionado === r.Lote ? 'row-selected' : '';
        const esFrac = r.Flujo === 'FRACCIONADO';
        const flujoBadge = esFrac
            ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold">FRACCIONADO</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-semibold">DIRECTO</span>`;

        const defFlacFloja = (r.Calidad?.flacido_pond || 0) + (r.Calidad?.cab_floja_pond || 0);
        const defDespMel = (r.Calidad?.cab_desprendida_pond || 0) + (r.Calidad?.melanosis_pond || 0);

        return `
            <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs ${sel}">
                <td class="px-3 py-2 font-semibold text-slate-800">${escapeHtml(r.Lote)}</td>
                <td class="px-3 py-2 text-slate-600">${escapeHtml(r.Fecha_Display)}</td>
                <td class="px-3 py-2 text-slate-800">${escapeHtml(r.Camaronera)}</td>
                <td class="px-3 py-2 text-slate-600">${escapeHtml(r.Piscina)}</td>
                <td class="px-3 py-2 text-center">${escapeHtml(r.Turno)}</td>
                <td class="px-3 py-2 text-center">${flujoBadge}</td>
                <td class="px-3 py-2 text-center font-medium text-slate-700">${escapeHtml(r.Fraccion_Label || 'Única')}</td>
                <td class="px-3 py-2 text-center font-mono text-slate-700">${escapeHtml(r.Hora_Llegada_Display || '-')}</td>
                <td class="px-3 py-2 text-center font-mono text-slate-600">${escapeHtml(r.Hora_Proceso_Display || '-')}</td>
                <td class="px-3 py-2 text-right font-mono">${escapeHtml(formatearLibras(r.Total_Recibido))}</td>
                <td class="px-3 py-2 text-right font-bold text-sky-800">${escapeHtml(formatearHorasMinutos(r.Espera_Horas))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(r.Calidad?.fresco_sano_pond || 0, 1))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(defFlacFloja, 1))}</td>
                <td class="px-3 py-2 text-right">${escapeHtml(formatearPorcentaje(defDespMel, 1))}</td>
            </tr>
        `;
    }).join('');

    el.innerHTML = `
        <div class="table-container">
            <table class="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                    <tr class="text-[11px] uppercase">
                        <th class="px-3 py-2.5">Lote</th>
                        <th class="px-3 py-2.5">Fecha</th>
                        <th class="px-3 py-2.5">Camaronera</th>
                        <th class="px-3 py-2.5">Piscina</th>
                        <th class="px-3 py-2.5 text-center">Turno</th>
                        <th class="px-3 py-2.5 text-center">Flujo</th>
                        <th class="px-3 py-2.5 text-center">Fracción / Tanda</th>
                        <th class="px-3 py-2.5 text-center">Hora Llegada</th>
                        <th class="px-3 py-2.5 text-center">Hora Proceso</th>
                        <th class="px-3 py-2.5 text-right">Libras Embarque</th>
                        <th class="px-3 py-2.5 text-right">Espera FIFO</th>
                        <th class="px-3 py-2.5 text-right">% Fresco Sano</th>
                        <th class="px-3 py-2.5 text-right">Flácido+Cab.Floja %</th>
                        <th class="px-3 py-2.5 text-right">Cab.Desp+Melanosis %</th>
                    </tr>
                </thead>
                <tbody>${cuerpo}</tbody>
            </table>
        </div>
    `;
}
