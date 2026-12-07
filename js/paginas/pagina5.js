/**
 * Página 5: Control de Lotes Bloqueados (BLOQUEOS.csv).
 * Respeta filtros globales (fechas, camaronera, clase) + filtros interactivos cruzados.
 */

import { escapeHtml } from '../util/texto.js';

let chartsP5 = {};

function destruirGraficasP5() {
    Object.values(chartsP5).forEach((ch) => {
        if (ch && typeof ch.destroy === 'function') ch.destroy();
    });
    chartsP5 = {};
}

function renderChartP5(canvasEl, key, config) {
    if (chartsP5[key]) chartsP5[key].destroy();
    if (!canvasEl || !window.Chart) return;
    chartsP5[key] = new window.Chart(canvasEl.getContext('2d'), config);
}

function filtrarP5(baseRecords, p5, ignorarDim = null) {
    const q = (p5.searchQuery || '').trim().toLowerCase();
    return baseRecords.filter((r) => {
        if (ignorarDim !== 'mes' && p5.mes && r.mes !== p5.mes) return false;
        if (ignorarDim !== 'cliente' && p5.cliente && r.cliente !== p5.cliente) return false;
        if (ignorarDim !== 'talla' && p5.talla && r.talla !== p5.talla) return false;
        if (ignorarDim !== 'proceso' && p5.proceso && r.proceso !== p5.proceso) return false;

        if (q) {
            const hay = `${r.Lote} ${r.op} ${r.cliente} ${r.producto} ${r.motivo} ${r.observacion} ${r.Camaronera}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });
}

export function renderPagina5(containerEl, filtrados, estado, onActualizarEstado) {
    if (!containerEl) return;

    const p5 = estado.pagina5;
    const baseRecords = filtrados.bloqueosFiltrados || [];
    const datos = filtrarP5(baseRecords, p5);

    // KPIs
    const totalPeso = datos.reduce((acc, r) => acc + r.peso, 0);
    const totalMasters = datos.reduce((acc, r) => acc + r.masters, 0);
    const lotesUnicos = new Set(datos.filter((r) => r.hasLote).map((r) => r.Lote)).size;
    const avgDias = datos.length
        ? Math.round(datos.reduce((acc, r) => acc + r.diasRetenido, 0) / datos.length)
        : 0;

    // Chips activos
    const chips = [];
    if (p5.mes) chips.push(`<span class="p5-chip" data-dim="mes">Mes: ${escapeHtml(p5.mes)} ✕</span>`);
    if (p5.cliente) chips.push(`<span class="p5-chip" data-dim="cliente">Cliente: ${escapeHtml(p5.cliente)} ✕</span>`);
    if (p5.talla) chips.push(`<span class="p5-chip" data-dim="talla">Talla: ${escapeHtml(p5.talla)} ✕</span>`);
    if (p5.proceso) chips.push(`<span class="p5-chip" data-dim="proceso">Proceso: ${escapeHtml(p5.proceso)} ✕</span>`);

    // Ordenamiento y paginación de tabla
    const filasOrdenadas = [...datos].sort((a, b) => {
        const dir = p5.sortAsc ? 1 : -1;
        if (p5.sortCol === 'peso') return (a.peso - b.peso) * dir;
        if (p5.sortCol === 'masters') return (a.masters - b.masters) * dir;
        if (p5.sortCol === 'dias') return (a.diasRetenido - b.diasRetenido) * dir;
        if (p5.sortCol === 'fecha') return String(a.fechaStr).localeCompare(String(b.fechaStr)) * dir;
        return String(a.Lote).localeCompare(String(b.Lote)) * dir;
    });

    const totalFilas = filasOrdenadas.length;
    const totalPaginas = Math.max(1, Math.ceil(totalFilas / p5.pageSize));
    const paginaSegura = Math.min(Math.max(1, p5.currentPage), totalPaginas);
    const inicio = (paginaSegura - 1) * p5.pageSize;
    const fin = inicio + p5.pageSize;
    const paginaFilas = filasOrdenadas.slice(inicio, fin);

    const filasHtml = paginaFilas.length === 0
        ? `<tr><td colspan="12" style="text-align:center; padding:24px; color:#64748b;">
            No hay registros bloqueados en el rango de fechas actual. Prueba presionar <strong>"Ver Histórico Global"</strong> en la barra superior.
           </td></tr>`
        : paginaFilas.map((r) => {
            let badgeClass = 'p5-badge-ok';
            if (r.diasRetenido > 180) badgeClass = 'p5-badge-high';
            else if (r.diasRetenido > 60) badgeClass = 'p5-badge-warn';

            return `
                <tr>
                    <td>${escapeHtml(r.fechaStr || '-')}</td>
                    <td><strong>${escapeHtml(r.Lote)}</strong></td>
                    <td>${escapeHtml(r.Camaronera)}</td>
                    <td>${escapeHtml(r.op)}</td>
                    <td>${escapeHtml(r.cliente)}</td>
                    <td><strong>${escapeHtml(r.talla)}</strong></td>
                    <td>${escapeHtml(r.proceso)}</td>
                    <td title="${escapeHtml(r.producto)}">${escapeHtml(r.producto.slice(0, 42))}${r.producto.length > 42 ? '…' : ''}</td>
                    <td>${escapeHtml(r.motivo || '-')}</td>
                    <td title="${escapeHtml(r.observacion)}">${escapeHtml((r.observacion || '-').slice(0, 38))}${(r.observacion || '').length > 38 ? '…' : ''}</td>
                    <td style="text-align:right;">${r.masters.toLocaleString()}</td>
                    <td style="text-align:right;"><strong>${r.peso.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></td>
                    <td><span class="p5-badge ${badgeClass}">${r.diasRetenido} d</span></td>
                </tr>
            `;
        }).join('');

    containerEl.innerHTML = `
        <div id="modulo-p5-bloqueos">
            <div class="p5-header">
                <div>
                    <h2>Control de Inventario y Lotes Bloqueados</h2>
                    <p>Archivo conectado: BLOQUEOS.csv | ${baseRecords.length.toLocaleString()} registros en filtro global</p>
                </div>
                <button type="button" id="p5-btnReset" class="p5-btn-reset">Restaurar Filtros P5</button>
            </div>

            <div class="p5-chips-bar">
                ${chips.length === 0
                    ? `<span class="p5-chips-label">Interacción cruzada:</span>
                       <span style="font-size:0.76rem; color:#64748b;">Haz clic en cualquier barra de las gráficas para filtrar (doble clic para limpiar).</span>`
                    : `<span class="p5-chips-label">Filtros activos:</span> ${chips.join('')}`
                }
            </div>

            <div class="p5-kpi-grid">
                <div class="p5-kpi-card danger">
                    <div class="p5-kpi-title">Peso Total Bloqueado</div>
                    <div class="p5-kpi-value">${totalPeso.toLocaleString('es-EC', { maximumFractionDigits: 0 })}</div>
                    <div class="p5-kpi-sub">Libras / Kg acumulados en selección</div>
                </div>
                <div class="p5-kpi-card accent">
                    <div class="p5-kpi-title">Total Masters Retenidos</div>
                    <div class="p5-kpi-value">${totalMasters.toLocaleString()}</div>
                    <div class="p5-kpi-sub">${totalFilas.toLocaleString()} líneas de bloqueo</div>
                </div>
                <div class="p5-kpi-card">
                    <div class="p5-kpi-title">Lotes Únicos Bloqueados</div>
                    <div class="p5-kpi-value">${lotesUnicos.toLocaleString()}</div>
                    <div class="p5-kpi-sub">Lotes identificados con retención</div>
                </div>
                <div class="p5-kpi-card success">
                    <div class="p5-kpi-title">Antigüedad Promedio</div>
                    <div class="p5-kpi-value">${avgDias} días</div>
                    <div class="p5-kpi-sub">Desde fecha de producción alta</div>
                </div>
            </div>

            <div class="p5-charts-grid">
                <div class="p5-chart-card">
                    <div class="p5-chart-header">
                        <h3>Peso Bloqueado por Mes de Producción</h3>
                        <span class="p5-chart-hint">Clic en barra para filtrar</span>
                    </div>
                    <div class="p5-chart-container"><canvas id="p5-chartMes"></canvas></div>
                </div>

                <div class="p5-chart-card">
                    <div class="p5-chart-header">
                        <h3>Top 10 Clientes por Volumen Bloqueado</h3>
                        <span class="p5-chart-hint">Clic en barra para filtrar</span>
                    </div>
                    <div class="p5-chart-container"><canvas id="p5-chartCliente"></canvas></div>
                </div>

                <div class="p5-chart-card">
                    <div class="p5-chart-header">
                        <h3>Distribución por Talla</h3>
                        <span class="p5-chart-hint">Clic en barra para filtrar</span>
                    </div>
                    <div class="p5-chart-container"><canvas id="p5-chartTalla"></canvas></div>
                </div>

                <div class="p5-chart-card">
                    <div class="p5-chart-header">
                        <h3>Distribución por Tipo de Proceso</h3>
                        <span class="p5-chart-hint">Clic en barra para filtrar</span>
                    </div>
                    <div class="p5-chart-container"><canvas id="p5-chartProceso"></canvas></div>
                </div>
            </div>

            <div class="p5-table-card">
                <div class="p5-table-toolbar">
                    <h3>Detalle de Registros Bloqueados (${totalFilas.toLocaleString()})</h3>
                    <div class="p5-table-controls">
                        <input type="text" id="p5-searchInput" value="${escapeHtml(p5.searchQuery)}" placeholder="Buscar lote, cliente, OP, motivo...">
                        <select id="p5-sortSelect">
                            <option value="peso" ${p5.sortCol === 'peso' ? 'selected' : ''}>Ordenar: Mayor Peso</option>
                            <option value="dias" ${p5.sortCol === 'dias' ? 'selected' : ''}>Ordenar: Mayor Antigüedad</option>
                            <option value="masters" ${p5.sortCol === 'masters' ? 'selected' : ''}>Ordenar: Masters</option>
                            <option value="fecha" ${p5.sortCol === 'fecha' ? 'selected' : ''}>Ordenar: Fecha</option>
                        </select>
                        <select id="p5-pageSizeSelect">
                            <option value="25" ${p5.pageSize === 25 ? 'selected' : ''}>25 filas</option>
                            <option value="50" ${p5.pageSize === 50 ? 'selected' : ''}>50 filas</option>
                            <option value="100" ${p5.pageSize === 100 ? 'selected' : ''}>100 filas</option>
                        </select>
                    </div>
                </div>

                <div class="p5-table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Fecha Alta</th>
                                <th>Lote</th>
                                <th>Camaronera</th>
                                <th>OP</th>
                                <th>Cliente</th>
                                <th>Talla</th>
                                <th>Proceso</th>
                                <th>Producto</th>
                                <th>Motivo</th>
                                <th>Observación</th>
                                <th style="text-align:right;">Masters</th>
                                <th style="text-align:right;">Peso Total</th>
                                <th>Retención</th>
                            </tr>
                        </thead>
                        <tbody>${filasHtml}</tbody>
                    </table>
                </div>

                <div class="p5-pagination-bar">
                    <span>${totalFilas === 0
                        ? 'Mostrando 0 de 0 registros'
                        : `Mostrando ${inicio + 1} - ${Math.min(fin, totalFilas)} de ${totalFilas.toLocaleString()} (Página ${paginaSegura} de ${totalPaginas})`}
                    </span>
                    <div class="p5-page-buttons">
                        <button type="button" class="p5-btn-page" id="p5-prevPage" ${paginaSegura <= 1 ? 'disabled' : ''}>← Anterior</button>
                        <button type="button" class="p5-btn-page" id="p5-nextPage" ${paginaSegura >= totalPaginas ? 'disabled' : ''}>Siguiente →</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    renderizarGraficasP5(baseRecords, p5, onActualizarEstado);

    // Eventos UI
    containerEl.querySelectorAll('.p5-chip').forEach((el) => {
        el.addEventListener('click', () => {
            const dim = el.dataset.dim;
            onActualizarEstado((st) => {
                st.pagina5[dim] = null;
                st.pagina5.currentPage = 1;
            });
        });
    });

    document.getElementById('p5-btnReset')?.addEventListener('click', () => {
        onActualizarEstado((st) => {
            st.pagina5.mes = null;
            st.pagina5.cliente = null;
            st.pagina5.talla = null;
            st.pagina5.proceso = null;
            st.pagina5.searchQuery = '';
            st.pagina5.currentPage = 1;
        });
    });

    document.getElementById('p5-searchInput')?.addEventListener('input', (e) => {
        const val = e.target.value;
        onActualizarEstado((st) => {
            st.pagina5.searchQuery = val;
            st.pagina5.currentPage = 1;
        });
        const inp = document.getElementById('p5-searchInput');
        if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
        }
    });

    document.getElementById('p5-sortSelect')?.addEventListener('change', (e) => {
        const val = e.target.value;
        onActualizarEstado((st) => {
            st.pagina5.sortCol = val;
            st.pagina5.sortAsc = false;
            st.pagina5.currentPage = 1;
        });
    });

    document.getElementById('p5-pageSizeSelect')?.addEventListener('change', (e) => {
        const val = Number(e.target.value) || 50;
        onActualizarEstado((st) => {
            st.pagina5.pageSize = val;
            st.pagina5.currentPage = 1;
        });
    });

    document.getElementById('p5-prevPage')?.addEventListener('click', () => {
        onActualizarEstado((st) => {
            st.pagina5.currentPage = Math.max(1, st.pagina5.currentPage - 1);
        });
    });

    document.getElementById('p5-nextPage')?.addEventListener('click', () => {
        onActualizarEstado((st) => {
            st.pagina5.currentPage = Math.min(totalPaginas, st.pagina5.currentPage + 1);
        });
    });

    ['p5-chartMes', 'p5-chartCliente', 'p5-chartTalla', 'p5-chartProceso'].forEach((id) => {
        document.getElementById(id)?.addEventListener('dblclick', () => {
            onActualizarEstado((st) => {
                st.pagina5.mes = null;
                st.pagina5.cliente = null;
                st.pagina5.talla = null;
                st.pagina5.proceso = null;
                st.pagina5.currentPage = 1;
            });
        });
    });
}

function agruparSuma(records, campo, topN = null, ordenarPorClave = false) {
    const map = new Map();
    records.forEach((r) => {
        const k = r[campo] || 'N/A';
        map.set(k, (map.get(k) || 0) + r.peso);
    });
    let arr = Array.from(map.entries()).map(([key, total]) => ({ key, total }));
    if (ordenarPorClave) {
        arr.sort((a, b) => a.key.localeCompare(b.key));
    } else {
        arr.sort((a, b) => b.total - a.total);
    }
    return topN ? arr.slice(0, topN) : arr;
}

function renderizarGraficasP5(baseRecords, p5, onActualizarEstado) {
    destruirGraficasP5();

    const toggleDim = (dim, val) => {
        onActualizarEstado((st) => {
            st.pagina5[dim] = st.pagina5[dim] === val ? null : val;
            st.pagina5.currentPage = 1;
        });
    };

    // 1. Por Mes
    const dataMes = agruparSuma(filtrarP5(baseRecords, p5, 'mes'), 'mes', null, true);
    renderChartP5(document.getElementById('p5-chartMes'), 'mes', {
        type: 'bar',
        data: {
            labels: dataMes.map((d) => d.key),
            datasets: [{
                label: 'Peso Bloqueado',
                data: dataMes.map((d) => Number(d.total.toFixed(1))),
                backgroundColor: dataMes.map((d) => (!p5.mes || p5.mes === d.key ? '#14466b' : '#cbd5e1')),
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, datalabels: { display: false } },
            onClick: (_e, els) => { if (els.length) toggleDim('mes', dataMes[els[0].index].key); }
        }
    });

    // 2. Top 10 Clientes
    const dataCli = agruparSuma(filtrarP5(baseRecords, p5, 'cliente'), 'cliente', 10);
    renderChartP5(document.getElementById('p5-chartCliente'), 'cliente', {
        type: 'bar',
        data: {
            labels: dataCli.map((d) => d.key),
            datasets: [{
                label: 'Peso Bloqueado',
                data: dataCli.map((d) => Number(d.total.toFixed(1))),
                backgroundColor: dataCli.map((d) => (!p5.cliente || p5.cliente === d.key ? '#d96b27' : '#cbd5e1')),
                borderRadius: 5
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, datalabels: { display: false } },
            onClick: (_e, els) => { if (els.length) toggleDim('cliente', dataCli[els[0].index].key); }
        }
    });

    // 3. Top 10 Tallas
    const dataTalla = agruparSuma(filtrarP5(baseRecords, p5, 'talla'), 'talla', 10);
    renderChartP5(document.getElementById('p5-chartTalla'), 'talla', {
        type: 'bar',
        data: {
            labels: dataTalla.map((d) => d.key),
            datasets: [{
                label: 'Peso Bloqueado',
                data: dataTalla.map((d) => Number(d.total.toFixed(1))),
                backgroundColor: dataTalla.map((d) => (!p5.talla || p5.talla === d.key ? '#0284c7' : '#cbd5e1')),
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, datalabels: { display: false } },
            onClick: (_e, els) => { if (els.length) toggleDim('talla', dataTalla[els[0].index].key); }
        }
    });

    // 4. Por Proceso
    const dataProc = agruparSuma(filtrarP5(baseRecords, p5, 'proceso'), 'proceso', 10);
    renderChartP5(document.getElementById('p5-chartProceso'), 'proceso', {
        type: 'bar',
        data: {
            labels: dataProc.map((d) => d.key),
            datasets: [{
                label: 'Peso Bloqueado',
                data: dataProc.map((d) => Number(d.total.toFixed(1))),
                backgroundColor: dataProc.map((d) => (!p5.proceso || p5.proceso === d.key ? '#1e7e5a' : '#cbd5e1')),
                borderRadius: 5
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, datalabels: { display: false } },
            onClick: (_e, els) => { if (els.length) toggleDim('proceso', dataProc[els[0].index].key); }
        }
    });
}
