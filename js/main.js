/**
 * Punto de entrada del dashboard gerencial OMARSA.
 * Carga datos desde servidor o subida manual, gestiona filtros globales
 * (fechas, Origen Propia/Tercero, Camaronera Oficial, Tipo Tratamiento Vivo Planta vs Camaronera, Clase),
 * navegación entre páginas y renderizado de la vista activa.
 */

import { cargarDatosDesdeServidor, cargarDatosDesdeArchivosLocales } from './datos/carga.js';
import { consolidarDatos } from './datos/consolidado.js';
import { clasificarOrigenCamaronera } from './datos/camaroneras.js';
import { crearEstadoInicial, obtenerRangoMesActual, getFilteredData } from './estado/filtros.js';
import { renderPagina1 } from './paginas/pagina1.js';
import { renderPagina2 } from './paginas/pagina2.js';
import { renderPagina3 } from './paginas/pagina3.js';
import { renderPagina4 } from './paginas/pagina4.js';
import { renderPagina5 } from './paginas/pagina5.js';
import { escapeHtml } from './util/texto.js';

let datosActuales = { consolidado: [], soloRecepcion: [], soloTallado: [], soloBloqueos: { registros: [] } };
let estadoActual = null;

function construirShell() {
    const root = document.getElementById('app-root');
    if (!root) return;

    root.innerHTML = `
        <header class="bg-slate-900 text-white px-6 py-4 shadow">
            <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 class="text-lg font-bold tracking-wide">OMARSA · Dashboard Gerencial de Calidad y Rendimiento</h1>
                    <p class="text-xs text-slate-300">Rendimiento industrial, calidad organoléptica, sabores, tiempos FIFO, residuales SO₂ y lotes bloqueados</p>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <button id="nav-pag-1" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">1. Rendimiento y Calidad</button>
                    <button id="nav-pag-2" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">2. Sabores y Combustible</button>
                    <button id="nav-pag-3" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">3. Tiempos FIFO</button>
                    <button id="nav-pag-4" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">4. Residuales SO₂</button>
                    <button id="nav-pag-5" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">5. Lotes Bloqueados</button>

                    <label class="cursor-pointer px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold">
                        <i class="fa-solid fa-upload mr-1"></i>Cargar CSV
                        <input id="local-csv-input" type="file" accept=".csv" multiple class="hidden">
                    </label>
                </div>
            </div>
        </header>

        <section class="max-w-7xl mx-auto px-6 pt-5">
            <div id="estado-carga" class="mb-3 text-xs text-slate-600"></div>

            <div class="card p-4 mb-5 flex flex-wrap items-end gap-3">
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Llegada Desde</label>
                    <input id="filtro-fecha-desde" type="date" class="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg">
                </div>
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Llegada Hasta</label>
                    <input id="filtro-fecha-hasta" type="date" class="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg">
                </div>
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Origen Camaronera</label>
                    <select id="filtro-origen-camaronera" class="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg">
                        <option value="TODAS">Propias y Terceros</option>
                        <option value="PROPIA">Propias (OMARSA)</option>
                        <option value="TERCERO">Terceros</option>
                    </select>
                </div>
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Camaronera Oficial</label>
                    <select id="filtro-camaronera" class="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg min-w-[200px] max-w-[240px]">
                        <option value="TODAS">Todas las Camaroneras</option>
                    </select>
                </div>
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Tratamiento</label>
                    <select id="filtro-tipo-tratamiento" class="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg">
                        <option value="TODOS">Todos (Planta + Camaronera)</option>
                        <option value="VIVO_PLANTA">Vivos en Planta (CVV / CV/SS)</option>
                        <option value="CAMARONERA">Tratados en Camaronera (CS / SS)</option>
                    </select>
                </div>
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Clase</label>
                    <select id="filtro-clase" class="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg">
                        <option value="TODAS">Todas las Clases</option>
                        <option value="A">Clase A</option>
                        <option value="B">Clase B</option>
                        <option value="C">Clase C</option>
                        <option value="D">Clase D</option>
                    </select>
                </div>
                <div class="flex flex-wrap gap-2">
                    <button id="btn-mes-actual" type="button" class="px-3 py-1.5 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-700">
                        Mes Actual
                    </button>
                    <button id="btn-historico-global" type="button" class="px-3 py-1.5 text-xs font-semibold bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300">
                        Histórico Global
                    </button>
                </div>
            </div>

            <main id="contenedor-pagina" class="pb-10"></main>
        </section>
    `;

    [1, 2, 3, 4, 5].forEach((num) => {
        document.getElementById(`nav-pag-${num}`)?.addEventListener('click', () => {
            actualizarEstado((st) => { st.paginaActiva = num; });
        });
    });

    document.getElementById('filtro-fecha-desde')?.addEventListener('change', (e) => {
        const val = e.target.value;
        actualizarEstado((st) => { st.global.fechaDesde = val; });
    });

    document.getElementById('filtro-fecha-hasta')?.addEventListener('change', (e) => {
        const val = e.target.value;
        actualizarEstado((st) => { st.global.fechaHasta = val; });
    });

    document.getElementById('filtro-origen-camaronera')?.addEventListener('change', (e) => {
        const val = e.target.value;
        actualizarEstado((st) => {
            st.global.origenCamaronera = val;
            if (st.global.camaronera !== 'TODAS') {
                const orig = clasificarOrigenCamaronera(st.global.camaronera);
                if (val !== 'TODAS' && orig !== val) {
                    st.global.camaronera = 'TODAS';
                }
            }
        });
        poblarCamaroneras();
    });

    document.getElementById('filtro-camaronera')?.addEventListener('change', (e) => {
        const val = e.target.value;
        actualizarEstado((st) => { st.global.camaronera = val; });
    });

    document.getElementById('filtro-tipo-tratamiento')?.addEventListener('change', (e) => {
        const val = e.target.value;
        actualizarEstado((st) => { st.global.tipoTratamiento = val; });
    });

    document.getElementById('filtro-clase')?.addEventListener('change', (e) => {
        const val = e.target.value;
        actualizarEstado((st) => { st.global.clase = val; });
    });

    document.getElementById('btn-mes-actual')?.addEventListener('click', () => {
        const rango = obtenerRangoMesActual(datosActuales);
        actualizarEstado((st) => {
            st.global.fechaDesde = rango.desde;
            st.global.fechaHasta = rango.hasta;
        });
    });

    document.getElementById('btn-historico-global')?.addEventListener('click', () => {
        actualizarEstado((st) => {
            st.global.fechaDesde = '';
            st.global.fechaHasta = '';
        });
    });

    document.getElementById('local-csv-input')?.addEventListener('change', async (e) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const { datasets, cargados } = await cargarDatosDesdeArchivosLocales(e.target.files);
        datosActuales = consolidarDatos(datasets);
        const rango = obtenerRangoMesActual(datosActuales);
        estadoActual = crearEstadoInicial(datosActuales);
        estadoActual.global.fechaDesde = rango.desde;
        estadoActual.global.fechaHasta = rango.hasta;
        poblarCamaroneras();
        setMensajeCarga(`Archivos locales cargados (${cargados.length}): ${cargados.join(', ')}`);
        renderVista();
    });
}

function setMensajeCarga(texto, esError = false) {
    const el = document.getElementById('estado-carga');
    if (!el) return;
    el.className = `mb-3 text-xs ${esError ? 'text-rose-700 font-semibold' : 'text-slate-600'}`;
    el.innerHTML = escapeHtml(texto);
}

function poblarCamaroneras() {
    const sel = document.getElementById('filtro-camaronera');
    if (!sel || !estadoActual) return;

    const origenSel = estadoActual.global.origenCamaronera || 'TODAS';
    const setCam = new Set();

    (datosActuales.consolidado || []).forEach((d) => {
        if (d.Camaronera && d.Camaronera !== 'Desconocida') setCam.add(d.Camaronera);
    });
    (datosActuales.soloRecepcion || []).forEach((r) => {
        if (r.Camaronera && r.Camaronera !== 'Desconocida') setCam.add(r.Camaronera);
    });
    (datosActuales.soloTallado || []).forEach((t) => {
        if (t.Camaronera && t.Camaronera !== 'Desconocida' && t.Camaronera !== 'Sin especificar') {
            setCam.add(t.Camaronera);
        }
    });
    ((datosActuales.soloBloqueos && datosActuales.soloBloqueos.registros) || []).forEach((b) => {
        if (b.Camaronera && b.Camaronera !== 'Desconocida' && b.Camaronera !== 'NO IDENTIFICADA') {
            setCam.add(b.Camaronera);
        }
    });

    const ordenadas = Array.from(setCam)
        .filter((c) => origenSel === 'TODAS' || clasificarOrigenCamaronera(c) === origenSel)
        .sort((a, b) => a.localeCompare(b, 'es'));

    const actual = estadoActual.global.camaronera;

    sel.innerHTML = `<option value="TODAS">Todas las Camaroneras</option>` + ordenadas
        .map((c) => `<option value="${escapeHtml(c)}" ${c === actual ? 'selected' : ''}>${escapeHtml(c)}</option>`)
        .join('');
}

function sincronizarControlesGlobales() {
    if (!estadoActual) return;
    const desdeEl = document.getElementById('filtro-fecha-desde');
    const hastaEl = document.getElementById('filtro-fecha-hasta');
    const origenEl = document.getElementById('filtro-origen-camaronera');
    const tratEl = document.getElementById('filtro-tipo-tratamiento');
    const claseEl = document.getElementById('filtro-clase');

    if (desdeEl) desdeEl.value = estadoActual.global.fechaDesde || '';
    if (hastaEl) hastaEl.value = estadoActual.global.fechaHasta || '';
    if (origenEl) origenEl.value = estadoActual.global.origenCamaronera || 'TODAS';
    if (tratEl) tratEl.value = estadoActual.global.tipoTratamiento || 'TODOS';
    if (claseEl) claseEl.value = estadoActual.global.clase || 'TODAS';

    [1, 2, 3, 4, 5].forEach((num) => {
        const btn = document.getElementById(`nav-pag-${num}`);
        if (!btn) return;
        if (estadoActual.paginaActiva === num) {
            btn.classList.add('active');
            btn.classList.remove('bg-slate-800', 'text-slate-200');
        } else {
            btn.classList.remove('active');
            btn.classList.add('bg-slate-800', 'text-slate-200');
        }
    });
}

function actualizarEstado(mutatorFn) {
    if (!estadoActual) return;
    mutatorFn(estadoActual);
    renderVista();
}

function renderVista() {
    if (!estadoActual) return;
    sincronizarControlesGlobales();

    const mainEl = document.getElementById('contenedor-pagina');
    if (!mainEl) return;

    const filtrados = getFilteredData(datosActuales, estadoActual);

    if (estadoActual.paginaActiva === 1) {
        renderPagina1(mainEl, filtrados, estadoActual, actualizarEstado);
    } else if (estadoActual.paginaActiva === 2) {
        renderPagina2(mainEl, filtrados, estadoActual, actualizarEstado);
    } else if (estadoActual.paginaActiva === 3) {
        renderPagina3(mainEl, filtrados, estadoActual, actualizarEstado);
    } else if (estadoActual.paginaActiva === 4) {
        renderPagina4(mainEl, filtrados, estadoActual, actualizarEstado);
    } else {
        renderPagina5(mainEl, filtrados, estadoActual, actualizarEstado);
    }
}

async function iniciarApp() {
    construirShell();
    setMensajeCarga('Cargando archivos CSV del repositorio...');

    const { datasets, faltantesObligatorios } = await cargarDatosDesdeServidor();
    datosActuales = consolidarDatos(datasets);
    estadoActual = crearEstadoInicial(datosActuales);

    poblarCamaroneras();

    if (faltantesObligatorios.length > 0) {
        setMensajeCarga(
            `No se encontraron en el servidor: ${faltantesObligatorios.join(', ')}. Puedes cargarlos con "Cargar CSV".`,
            true
        );
    } else {
        const totalBloqueos = (datosActuales.soloBloqueos && datosActuales.soloBloqueos.registros)
            ? datosActuales.soloBloqueos.registros.length
            : 0;
        setMensajeCarga(
            `Datos cargados: ${datosActuales.consolidado.length} lotes consolidados · ${datosActuales.soloRecepcion.length} registros en recepción FIFO · ${datosActuales.soloTallado.length} análisis residuales SO₂ · ${totalBloqueos} registros bloqueados.`
        );
    }

    renderVista();
}

document.addEventListener('DOMContentLoaded', iniciarApp);
