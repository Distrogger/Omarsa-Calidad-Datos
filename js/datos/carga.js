/**
 * Lectura de archivos CSV desde el servidor/repositorio o carga local mediante PapaParse.
 */

import { CONFIG_ARCHIVOS } from '../config.js';

function detectarSeparador(texto, separadorConfig) {
    if (separadorConfig && separadorConfig !== 'auto') {
        const primeraLinea = (texto || '').split(/\r?\n/)[0] || '';
        const cuentaConfig = (primeraLinea.match(new RegExp(`\\${separadorConfig}`, 'g')) || []).length;
        if (cuentaConfig > 0) return separadorConfig;
    }
    // Auto-detección de PapaParse cuando no hay separador claro en la cabecera
    return '';
}

function parseTextoCSV(texto, delimiterConfig) {
    return new Promise((resolve) => {
        if (!window.Papa || !texto) {
            resolve([]);
            return;
        }
        const limpio = texto.replace(/^\uFEFF/, '');
        const delim = detectarSeparador(limpio, delimiterConfig);

        window.Papa.parse(limpio, {
            header: true,
            delimiter: delim,
            dynamicTyping: false,
            skipEmptyLines: 'greedy',
            complete: (results) => {
                const rows = Array.isArray(results.data) ? results.data : [];
                const validas = rows.filter((r) =>
                    r && Object.values(r).some((v) => v !== null && v !== undefined && String(v).trim() !== '')
                );
                resolve(validas);
            },
            error: () => resolve([])
        });
    });
}

async function fetchConRespaldo(rutas) {
    for (const ruta of rutas || []) {
        try {
            const resp = await fetch(ruta, { cache: 'no-store' });
            if (resp.ok) {
                return await resp.text();
            }
        } catch (_err) {
            // Intentar siguiente ruta candidata
        }
    }
    return null;
}

function normalizarNombreArchivo(nombre) {
    return String(nombre || '')
        .toLowerCase()
        .replace(/\.csv$/i, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function buscarArchivoLocal(cfg, archivosDisponibles) {
    const candidatos = [
        cfg.nombre,
        ...(cfg.rutas || []).map((r) => r.replace(/^\.?\//, ''))
    ]
        .filter(Boolean)
        .map((n) => n.toLowerCase());

    for (const cand of candidatos) {
        if (archivosDisponibles.has(cand)) {
            return archivosDisponibles.get(cand);
        }
    }

    const pistas = [
        cfg.clave,
        cfg.nombre,
        ...(cfg.rutas || [])
    ]
        .filter(Boolean)
        .map(normalizarNombreArchivo);

    for (const [nombreOrig, file] of archivosDisponibles.entries()) {
        const normFile = normalizarNombreArchivo(nombreOrig);
        if (pistas.some((p) => p && (normFile.includes(p) || p.includes(normFile)))) {
            return file;
        }
    }

    return null;
}

export async function cargarDatosDesdeServidor() {
    const datasets = {};
    const faltantesObligatorios = [];

    for (const cfg of Object.values(CONFIG_ARCHIVOS)) {
        const texto = await fetchConRespaldo(cfg.rutas);
        if (texto !== null) {
            datasets[cfg.clave] = await parseTextoCSV(texto, cfg.separadorColumna);
        } else {
            datasets[cfg.clave] = [];
            if (!cfg.opcional) {
                faltantesObligatorios.push(cfg.nombre || cfg.clave);
            }
        }
    }

    return { datasets, faltantesObligatorios };
}

export async function cargarDatosDesdeArchivosLocales(fileList) {
    const archivosDisponibles = new Map();
    Array.from(fileList || []).forEach((file) => {
        archivosDisponibles.set(file.name.toLowerCase(), file);
    });

    const datasets = {};
    const cargados = [];
    const noEncontrados = [];

    for (const cfg of Object.values(CONFIG_ARCHIVOS)) {
        const archivoMatch = buscarArchivoLocal(cfg, archivosDisponibles);
        if (archivoMatch) {
            const texto = await archivoMatch.text();
            datasets[cfg.clave] = await parseTextoCSV(texto, cfg.separadorColumna);
            cargados.push(archivoMatch.name);
        } else {
            datasets[cfg.clave] = [];
            if (!cfg.opcional) {
                noEncontrados.push(cfg.nombre || cfg.clave);
            }
        }
    }

    return { datasets, cargados, noEncontrados };
}
```[cite: 46]

Si con esto aún ves datos en cero o la Página 2 vacía, pásame **`js/config.js`** y **`js/datos/consolidado.js`** para revisar cómo se unen las tablas y se arman las propiedades de cada lote.
