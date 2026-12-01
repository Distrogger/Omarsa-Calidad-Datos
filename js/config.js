/**
 * Configuración global del dashboard gerencial OMARSA.
 * Define rutas de CSV, separadores por archivo, años operativos (2024-2030),
 * umbrales de operación y colores de la paleta.
 */

export const CONFIG_ARCHIVOS = {
    liquidaciones: {
        clave: 'liquidaciones',
        nombre: 'OMIPROD0016_tblControlDeLotesTmp.csv',
        rutas: ['./OMIPROD0016_tblControlDeLotesTmp.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: false
    },
    sabores: {
        clave: 'sabores',
        nombre: 'Sabor_Desglosado_Validado.csv',
        rutas: ['./Sabor_Desglosado_Validado.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: false
    },
    metabisulfito: {
        clave: 'metabisulfito',
        nombre: 'Metabisulfito_Validado.csv',
        rutas: ['./Metabisulfito_Validado.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: false
    },
    branquias: {
        clave: 'branquias',
        nombre: 'Reporte_Branquias_Oscuras.csv',
        rutas: ['./Reporte_Branquias_Oscuras.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: false
    },
    recepcion: {
        clave: 'recepcion',
        nombre: 'INFROMACION RECEPCION.csv',
        rutas: ['./INFROMACION RECEPCION.csv', './INFORMACION RECEPCION.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: true
    }
};

export const RANGO_ANIOS_OPERATIVOS = {
    min: 2024,
    max: 2030
};

export const UMBRALES = {
    esperaCriticaHoras: 8,
    minLotesMuestraMapaCalor: 3,
    frescoYSanoMinimoClaseA: 60,
    frescoYSanoMinimoTalla: 46,
    claseAVerdeMinimo: 60,
    claseAAmarilloMinimo: 40,
    flacidoMasCabFlojaMaxReferencia: 15
};

export const PALETA_COLORES = {
    claseA: '#10b981',
    claseB: '#f59e0b',
    claseC: '#ef4444',
    claseD: '#6366f1',
    rechazo: '#475569',
    noAsignado: '#cbd5e1',
    fresco: '#0d9488',
    combustible: '#4f46e5',
    tierra: '#f59e0b',
    choclo: '#eab308',
    mangle: '#8b5cf6',
    gallinaza: '#ec4899',
    alertaCritica: '#dc2626',
    neutroGris: '#94a3b8'
};
```[cite: 48]

---

### 2. `js/main.js` actualizado

```javascript
/**
 * Punto de entrada del dashboard gerencial OMARSA.
 * Carga datos desde servidor o subida manual, gestiona filtros globales,
 * navegación entre páginas y renderizado de la vista activa.
 */

import { cargarDatosDesdeServidor, cargarDatosDesdeArchivosLocales } from './datos/carga.js';
import { consolidarDatos } from './datos/consolidado.js';
import { crearEstadoInicial, obtenerRangoMesActual, getFilteredData } from './estado/filtros.js';
import { renderPagina1 } from './paginas/pagina1.js';
import { renderPagina2 } from './paginas/pagina2.js';
import { renderPagina3 } from './paginas/pagina3.js';
import { escapeHtml } from './util/texto.js';

let datosActuales = { consolidado: [], soloRecepcion: [] };
let estadoActual = null;

function construirShell() {
    const root = document.getElementById('app-root');
    if (!root) return;

    root.innerHTML = `
        <header class="bg-slate-900 text-white px-6 py-4 shadow">
            <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 class="text-lg font-bold tracking-wide">OMARSA · Dashboard Gerencial de Calidad y Rendimiento</h1>
                    <p class="text-xs text-slate-300">Rendimiento industrial, calidad organoléptica, sabores y tiempos FIFO en patio</p>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <button id="nav-pag-1" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">1. Rendimiento y Calidad</button>
                    <button id="nav-pag-2" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">2. Sabores y Combustible</button>
                    <button id="nav-pag-3" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">3. Tiempos FIFO</button>
                    <button id="nav-pag-4" type="button" class="tab-btn px-3.5 py-2 rounded-lg text-xs">4. Calidad y Pendientes</button>

                    <label class="cursor-pointer px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold">
                        <i class="fa-solid fa-upload mr-1"></i>Cargar CSV
                        <input id="local-csv-input" type="file" accept=".csv" multiple class="hidden">
                    </label>
                </div>
            </div>
        </header>

        <section class="max-w-7xl mx-auto px-6 pt-5">
            <div id="estado-carga" class="mb-3 text-xs text-slate-600"></div>

            <div class="card p-4 mb-5 flex flex-wrap items-end gap-4">
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Llegada Desde</label>
                    <input id="filtro-fecha-desde" type="date" class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">
                </div>
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Llegada Hasta</label>
                    <input id="filtro-fecha-hasta" type="date" class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">
                </div>
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Camaronera Oficial</label>
                    <select id="filtro-camaronera" class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg min-w-[220px]">
                        <option value="TODAS">Todas las Camaroneras</option>
                    </select>
                </div>
                <div>
                    <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Clase</label>
                    <select id="filtro-clase" class="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">
                        <option value="TODAS">Todas las Clases</option>
                        <option value="A">Clase A</option>
                        <option value="B">Talla (B)</option>
                        <option value="C">Clase C</option>
                        <option value="D">Clase D</option>
                    </select>
                </div>
                <div class="flex flex-wrap gap-2">
                    <button id="btn-mes-actual" type="button" class="px-3 py-1.5 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-700">
                        Mes Actual
                    </button>
                    <button id="btn-historico-global" type="button" class="px-3 py-1.5 text-xs font-semibold bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300">
                        Ver Histórico Global
                    </button>
                </div>
            </div>

            <main id="contenedor-pagina" class="pb-10"></main>
        </section>
    `;

    [1, 2, 3, 4].forEach((num) => {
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

    document.getElementById('filtro-camaronera')?.addEventListener('change', (e) => {
        const val = e.target.value;
        actualizarEstado((st) => { st.global.camaronera = val; });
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
        const paginaPrevia = estadoActual?.paginaActiva || 1;
        const { datasets, cargados, noEncontrados = [] } = await cargarDatosDesdeArchivosLocales(e.target.files);
        datosActuales = consolidarDatos(datasets);
        const rango = obtenerRangoMesActual(datosActuales);
        estadoActual = crearEstadoInicial(datosActuales);
        estadoActual.paginaActiva = paginaPrevia;
        estadoActual.global.fechaDesde = rango.desde;
        estadoActual.global.fechaHasta = rango.hasta;
        poblarCamaroneras();
        const avisoFaltantes = noEncontrados.length > 0 ? ` · Faltantes: ${noEncontrados.join(', ')}` : '';
        setMensajeCarga(`Archivos locales cargados (${cargados.length}): ${cargados.join(', ')}${avisoFaltantes}`, noEncontrados.length > 0);
        renderVista();
        e.target.value = '';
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

    const setCam = new Set();
    (datosActuales.consolidado || []).forEach((d) => {
        if (d.Camaronera && d.Camaronera !== 'Desconocida') setCam.add(d.Camaronera);
    });
    (datosActuales.soloRecepcion || []).forEach((r) => {
        if (r.Camaronera && r.Camaronera !== 'Desconocida') setCam.add(r.Camaronera);
    });

    const ordenadas = Array.from(setCam).sort((a, b) => a.localeCompare(b, 'es'));
    const actual = estadoActual.global.camaronera;

    sel.innerHTML = `<option value="TODAS">Todas las Camaroneras</option>` + ordenadas
        .map((c) => `<option value="${escapeHtml(c)}" ${c === actual ? 'selected' : ''}>${escapeHtml(c)}</option>`)
        .join('');
}

function sincronizarControlesGlobales() {
    if (!estadoActual) return;
    const desdeEl = document.getElementById('filtro-fecha-desde');
    const hastaEl = document.getElementById('filtro-fecha-hasta');
    const camEl = document.getElementById('filtro-camaronera');
    const claseEl = document.getElementById('filtro-clase');

    if (desdeEl) desdeEl.value = estadoActual.global.fechaDesde || '';
    if (hastaEl) hastaEl.value = estadoActual.global.fechaHasta || '';
    if (camEl) camEl.value = estadoActual.global.camaronera || 'TODAS';
    if (claseEl) claseEl.value = estadoActual.global.clase || 'TODAS';

    [1, 2, 3, 4].forEach((num) => {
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

    try {
        const filtrados = getFilteredData(datosActuales, estadoActual);

        if (estadoActual.paginaActiva === 1) {
            renderPagina1(mainEl, filtrados, estadoActual, actualizarEstado);
        } else if (estadoActual.paginaActiva === 2) {
            renderPagina2(mainEl, filtrados, estadoActual, actualizarEstado);
        } else if (estadoActual.paginaActiva === 3) {
            renderPagina3(mainEl, filtrados, estadoActual, actualizarEstado);
        } else {
            mainEl.innerHTML = `
                <div class="card p-8 text-center space-y-2">
                    <h2 class="text-base font-bold text-slate-800">Página 4 · Datos de Calidad y Pendientes</h2>
                    <p class="text-xs text-slate-500">Sección reservada para diseño posterior.</p>
                </div>
            `;
        }
    } catch (err) {
        console.error('Error al renderizar vista:', err);
        setMensajeCarga(`Error en vista: ${err.message || err}`, true);
        mainEl.innerHTML = `
            <div class="card p-6 border border-rose-200 bg-rose-50 text-rose-900 space-y-1">
                <h2 class="text-sm font-bold">No se pudo renderizar esta página</h2>
                <p class="text-xs font-mono">${escapeHtml(String(err.message || err))}</p>
            </div>
        `;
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
        setMensajeCarga(
            `Datos cargados: ${datosActuales.consolidado.length} lotes consolidados · ${datosActuales.soloRecepcion.length} registros en recepción FIFO.`
        );
    }

    renderVista();
}

document.addEventListener('DOMContentLoaded', iniciarApp);
```[cite: 47]

Si tras subir esto la Página 2 sigue mostrando un mensaje de error o sigue vacía, o la tabla de la Página 1 sigue sin sumar 100%, pásame **`js/datos/consolidado.js`** y **`js/render/tablas.js`** / **`js/render/graficas.js`** para revisarlos directamente.
