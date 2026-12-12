/**
 * Renderizado de tablas compactas (encabezados cortos, sin subtítulos en clases,
 * nombres de camaroneras en dos líneas, Talla / Gramaje, Muda % después de % Fresco y Sano,
 * Brq. Osc, Atq. Bact. % y Desv./Desc.).
 */

import { escapeHtml } from '../util/texto.js';
import { formatearPorcentaje, formatearLibras, formatearHorasMinutos } from '../util/numeros.js';
import { PALETA_COLORES } from '../config.js';

function renderCeldaCamaronera2Lineas(nombre) {
    const texto = escapeHtml(nombre || '-');
    return `<div class="leading-tight whitespace-normal break-words max-w-[145px] min-w-[110px] line-clamp-2" title="${texto}">${texto}</div>`;
}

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
        <tr class="border-b border-slate-100 hover:bg-slate-50 text-[11px]">
            <td class="px-2 py-1.5 font-semibold text-slate-800 whitespace-nowrap">${escapeHtml(f.lote)}</td>
            <td class="px-2 py-1.5 text-slate-600 whitespace-nowrap">${escapeHtml(f.fecha)}</td>
            <td class="px-2 py-1.5 text-slate-800">${renderCeldaCamaronera2Lineas(f.camaronera)}</td>
            <td class="px-2 py-1.5 text-slate-600 whitespace-nowrap">${escapeHtml(f.piscina)}</td>
            <td class="px-2 py-1.5 text-center font-medium text-sky-800 whitespace-nowrap">${escapeHtml(f.talla || '-')}</td>
            <td class="px-2 py-1.5 text-right font-mono text-slate-700 whitespace-nowrap">${escapeHtml(formatearLibras(f.librasRecibidas))}</td>
            <td class="px-2 py-1.5 text-right font-semibold text-emerald-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.frescoSanoPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.mudadoPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.flacidoPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.cabFlojaPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.hepatopancreasPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.cabezaNaranjaPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.ataqueBactPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.branquiasOscurasPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.tierraPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.chocloPct, 1))}</td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.combustiblePct, 2))}</td>
            <td class="px-2 py-1.5 text-right font-semibold text-emerald-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctA, 1))}</td>
            <td class="px-2 py-1.5 text-right font-semibold text-amber-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctB, 1))}</td>
            <td class="px-2 py-1.5 text-right font-semibold text-rose-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctC, 1))}</td>
            <td class="px-2 py-1.5 text-right font-semibold text-indigo-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctD, 1))}</td>
            <td class="px-2 py-1.5 text-right font-semibold text-slate-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctColaRechazo, 1))}</td>
            <td class="px-2 py-1.5 text-right text-slate-500 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctDesviacionDescarte, 1))}</td>
        </tr>
    `).join('');

    el.innerHTML = `
        <div class="table-container">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="text-[10px] uppercase leading-tight">
                        <th class="px-2 py-2 whitespace-nowrap">Lote</th>
                        <th class="px-2 py-2 whitespace-nowrap">Fecha</th>
                        <th class="px-2 py-2">Camaronera</th>
                        <th class="px-2 py-2 whitespace-nowrap">Pisc.</th>
                        <th class="px-2 py-2 text-center whitespace-nowrap">Talla / Gram.</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Lbs Rec.</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Fresco y Sano</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Muda %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Flác. %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Cab. Flj %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Hepato %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Cab. Nar %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Atq. Bact. %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Brq. Osc</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Tierra %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Choclo %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Comb. %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Clase A</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Clase B</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Clase C</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Clase D</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Cola/Rech</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Desv./Desc.</th>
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
            <tr data-camaronera="${escapeHtml(f.camaronera)}" class="ranking-row cursor-pointer border-b border-slate-100 hover:bg-slate-50 text-[11px] ${selectedClass}">
                <td class="px-2 py-1.5 font-bold text-slate-500 whitespace-nowrap">${idx + 1}</td>
                <td class="px-2 py-1.5 font-semibold text-slate-800">${renderCeldaCamaronera2Lineas(f.camaronera)}</td>
                <td class="px-2 py-1.5 text-center whitespace-nowrap">
                    <span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold ${bClass}">
                        ${escapeHtml(f.semaforo.estado)}
                    </span>
                </td>
                <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearLibras(f.librasProcesadas))}</td>
                <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.frescoSanoPct, 1))}</td>
                <td class="px-2 py-1.5 text-right font-semibold text-emerald-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctA, 1))}</td>
                <td class="px-2 py-1.5 text-right text-amber-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctB, 1))}</td>
                <td class="px-2 py-1.5 text-right text-rose-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctC, 1))}</td>
                <td class="px-2 py-1.5 text-right text-indigo-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctD, 1))}</td>
                <td class="px-2 py-1.5 text-right text-slate-700 whitespace-nowrap">${escapeHtml(formatearPorcentaje(f.pctRechazo, 1))}</td>
                <td class="px-2 py-1.5 w-32">
                    <div class="comp-bar" title="Composición: Clase A, B, C, D, Rechazo">
                        <div class="comp-seg" style="width:${Math.max(0, f.pctA)}%; background:${PALETA_COLORES.claseA}"></div>
                        <div class="comp-seg" style="width:${Math.max(0, f.pctB)}%; background:${PALETA_COLORES.claseB}"></div>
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
                    <tr class="text-[10px] uppercase leading-tight">
                        <th class="px-2 py-2 whitespace-nowrap">#</th>
                        <th class="px-2 py-2">Camaronera / Prov.</th>
                        <th class="px-2 py-2 text-center whitespace-nowrap">Estado</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Lbs Proc.</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Fresco y Sano</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Clase A</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Clase B</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Clase C</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Clase D</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Rechazo</th>
                        <th class="px-2 py-2 whitespace-nowrap">Composición</th>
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
            ? `<span class="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold">FRACC.</span>`
            : `<span class="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-semibold">DIRECTO</span>`;

        const defFlacFloja = (r.Calidad?.flacido_pond || 0) + (r.Calidad?.cab_floja_pond || 0);
        const defDespMel = (r.Calidad?.cab_desprendida_pond || 0) + (r.Calidad?.melanosis_pond || 0);

        return `
            <tr class="border-b border-slate-100 hover:bg-slate-50 text-[11px] ${sel}">
                <td class="px-2 py-1.5 font-semibold text-slate-800 whitespace-nowrap">${escapeHtml(r.Lote)}</td>
                <td class="px-2 py-1.5 text-slate-600 whitespace-nowrap">${escapeHtml(r.Fecha_Display)}</td>
                <td class="px-2 py-1.5 text-slate-800">${renderCeldaCamaronera2Lineas(r.Camaronera)}</td>
                <td class="px-2 py-1.5 text-slate-600 whitespace-nowrap">${escapeHtml(r.Piscina)}</td>
                <td class="px-2 py-1.5 text-center whitespace-nowrap">${escapeHtml(r.Turno)}</td>
                <td class="px-2 py-1.5 text-center whitespace-nowrap">${flujoBadge}</td>
                <td class="px-2 py-1.5 text-center font-medium text-slate-700 whitespace-nowrap">${escapeHtml(r.Fraccion_Label || 'Única')}</td>
                <td class="px-2 py-1.5 text-center font-mono text-slate-700 whitespace-nowrap">${escapeHtml(r.Hora_Llegada_Display || '-')}</td>
                <td class="px-2 py-1.5 text-center font-mono text-slate-600 whitespace-nowrap">${escapeHtml(r.Hora_Proceso_Display || '-')}</td>
                <td class="px-2 py-1.5 text-right font-mono whitespace-nowrap">${escapeHtml(formatearLibras(r.Total_Recibido))}</td>
                <td class="px-2 py-1.5 text-right font-bold text-sky-800 whitespace-nowrap">${escapeHtml(formatearHorasMinutos(r.Espera_Horas))}</td>
                <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(r.Calidad?.fresco_sano_pond || 0, 1))}</td>
                <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(defFlacFloja, 1))}</td>
                <td class="px-2 py-1.5 text-right whitespace-nowrap">${escapeHtml(formatearPorcentaje(defDespMel, 1))}</td>
            </tr>
        `;
    }).join('');

    el.innerHTML = `
        <div class="table-container">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="text-[10px] uppercase leading-tight">
                        <th class="px-2 py-2 whitespace-nowrap">Lote</th>
                        <th class="px-2 py-2 whitespace-nowrap">Fecha</th>
                        <th class="px-2 py-2">Camaronera</th>
                        <th class="px-2 py-2 whitespace-nowrap">Pisc.</th>
                        <th class="px-2 py-2 text-center whitespace-nowrap">Turno</th>
                        <th class="px-2 py-2 text-center whitespace-nowrap">Flujo</th>
                        <th class="px-2 py-2 text-center whitespace-nowrap">Tanda</th>
                        <th class="px-2 py-2 text-center whitespace-nowrap">Hr Lleg.</th>
                        <th class="px-2 py-2 text-center whitespace-nowrap">Hr Proc.</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Lbs Emb.</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Espera</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">% Fresco y Sano</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">Flác+C.Flj %</th>
                        <th class="px-2 py-2 text-right whitespace-nowrap">C.Desp+Mel %</th>
                    </tr>
                </thead>
                <tbody>${cuerpo}</tbody>
            </table>
        </div>
    `;
}
