/**
 * Renderizado de tarjetas KPI y titulares de lectura rápida (escapando texto de CSV).
 */

import { escapeHtml } from '../util/texto.js';
import { formatearLibras, formatearMoneda, formatearPorcentaje, formatearHorasMinutos } from '../util/numeros.js';

export function renderKpisPagina1(containerId, datosRendimiento) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const { rendimientoPct, librasProcesadas, valorLiquidado } = datosRendimiento;
    el.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="card p-5 border-l-4 border-sky-600">
                <div class="text-xs font-semibold uppercase text-slate-500">Rendimiento Industrial (Procesadas / Recibidas)</div>
                <div class="text-3xl font-bold text-slate-900 mt-1">${escapeHtml(formatearPorcentaje(rendimientoPct, 1))}</div>
            </div>
            <div class="card p-5 border-l-4 border-emerald-600">
                <div class="text-xs font-semibold uppercase text-slate-500">Libras Procesadas Totales</div>
                <div class="text-3xl font-bold text-slate-900 mt-1">${escapeHtml(formatearLibras(librasProcesadas))} lbs</div>
                <div class="text-sm font-semibold text-emerald-700 mt-1">Valor Liq: ${escapeHtml(formatearMoneda(valorLiquidado))}</div>
            </div>
        </div>
    `;
}

export function renderKpisPagina2(containerId, kpis) {
    const el = document.getElementById(containerId);
    if (!el) return;

    el.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="card p-4 border-l-4 border-teal-600">
                <div class="text-xs font-semibold uppercase text-slate-500">Sabor Característico</div>
                <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml(formatearPorcentaje(kpis.caracteristicoPct, 1))}</div>
            </div>
            <div class="card p-4 border-l-4 border-indigo-600">
                <div class="text-xs font-semibold uppercase text-slate-500">Combustible</div>
                <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml(formatearPorcentaje(kpis.combustiblePct, 2))}</div>
            </div>
            <div class="card p-4 border-l-4 border-amber-500">
                <div class="text-xs font-semibold uppercase text-slate-500">Tierra Total</div>
                <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml(formatearPorcentaje(kpis.tierraPct, 1))}</div>
            </div>
            <div class="card p-4 border-l-4 border-rose-500">
                <div class="text-xs font-semibold uppercase text-slate-500">Choclo / Mangle / Gallinaza</div>
                <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml(formatearPorcentaje(kpis.atipicosTotalPct, 1))}</div>
            </div>
        </div>
    `;
}

export function renderKpisPagina3(containerId, titularId, kpis, titularTexto) {
    const el = document.getElementById(containerId);
    if (el) {
        el.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div class="card p-4 border-l-4 border-slate-700">
                    <div class="text-xs font-semibold uppercase text-slate-500">Lotes Evaluados</div>
                    <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml((kpis.totalLotesEvaluados || 0).toLocaleString('en-US'))}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml((kpis.totalTandas || 0).toLocaleString('en-US'))} tandas/llegadas</div>
                </div>
                <div class="card p-4 border-l-4 border-sky-600">
                    <div class="text-xs font-semibold uppercase text-slate-500">Espera Ponderada FIFO</div>
                    <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml(formatearHorasMinutos(kpis.esperaPonderadaHoras))}</div>
                </div>
                <div class="card p-4 border-l-4 border-teal-600">
                    <div class="text-xs font-semibold uppercase text-slate-500">Fresco y Sano %</div>
                    <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml(formatearPorcentaje(kpis.frescoSanoPct, 1))}</div>
                </div>
                <div class="card p-4 border-l-4 border-amber-500">
                    <div class="text-xs font-semibold uppercase text-slate-500">Flácido + Cab. Floja %</div>
                    <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml(formatearPorcentaje(kpis.flacidoCabFlojaPct, 1))}</div>
                </div>
                <div class="card p-4 border-l-4 border-rose-600">
                    <div class="text-xs font-semibold uppercase text-slate-500">Cab. Desp. + Melanosis %</div>
                    <div class="text-2xl font-bold text-slate-900 mt-1">${escapeHtml(formatearPorcentaje(kpis.cabDespMelanosisPct, 1))}</div>
                </div>
            </div>
        `;
    }

    const tit = document.getElementById(titularId);
    if (tit) {
        tit.innerHTML = `<i class="fa-solid fa-bolt text-amber-500 mr-2"></i><span>${escapeHtml(titularTexto)}</span>`;
    }
}
