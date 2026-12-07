/**
 * Carga y parseo de los archivos CSV desde servidor o subida manual.
 * Incluye soporte para la matriz dinámica de BLOQUEOS.csv.
 */

import { CONFIG_ARCHIVOS } from '../config.js';

function detectarSeparador(texto, fallback = ';') {
    const primeraLinea = (texto.split(/\r?\n/).find((l) => l.trim().length > 0)) || '';
    const cuentaPuntoYComa = (primeraLinea.match(/;/g) || []).length;
    const cuentaComa = (primeraLinea.match(/,/g) || []).length;
    if (cuentaPuntoYComa === 0 && cuentaComa === 0) return fallback;
    return cuentaPuntoYComa >= cuentaComa ? ';' : ',';
}

function parseTextoCSV(texto, delimiterConfig, clave = '') {
    return new Promise((resolve) => {
        if (!window.Papa || !texto) {
            resolve([]);
            return;
        }
        const limpio = texto.replace(/^\uFEFF/, '');

        // BLOQUEOS.csv es una tabla dinámica con 3 filas de encabezado antes de las cabeceras reales
        if (clave === 'bloqueos') {
            window.Papa.parse(limpio, {
                delimiter: ';',
                header: false,
                skipEmptyLines: false,
                complete: (results) => resolve(Array.isArray(results.data) ? results.data : []),
                error: () => resolve([])
            });
            return;
        }

        const delim = detectarSeparador(limpio, delimiterConfig);

        window.Papa.parse(limpio, {
            delimiter: delim,
            header: true,
            skipEmptyLines: 'greedy',
            transformHeader: (h) => h.replace(/^\uFEFF/, '').trim(),
            complete: (results) => resolve(results.data || []),
            error: () => resolve([])
        });
    });
}

async function fetchPrimerDisponible(rutas) {
    for (const ruta of rutas) {
        try {
            const resp = await fetch(`${ruta}?v=${Date.now()}`, { cache: 'no-store' });
            if (resp.ok) {
                const texto = await resp.text();
                if (texto && texto.trim().length > 0) {
                    return texto;
                }
            }
        } catch (_err) {
            // Intentar siguiente ruta
        }
    }
    return null;
}

function normalizarNombreArchivo(str) {
    return (str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '');
}

export async function cargarDatosDesdeServidor() {
    const datasets = {};
    const faltantesObligatorios = [];

    for (const cfg of Object.values(CONFIG_ARCHIVOS)) {
        const texto = await fetchPrimerDisponible(cfg.rutas);
        if (texto !== null) {
            datasets[cfg.clave] = await parseTextoCSV(texto, cfg.separadorColumna, cfg.clave);
        } else {
            datasets[cfg.clave] = [];
            if (!cfg.opcional) {
                faltantesObligatorios.push(cfg.nombre);
            }
        }
    }

    return { datasets, faltantesObligatorios };
}

export async function cargarDatosDesdeArchivosLocales(fileList) {
    const archivos = Array.from(fileList || []);
    const datasets = {};
    const cargados = [];

    for (const cfg of Object.values(CONFIG_ARCHIVOS)) {
        const esperadoNorm = normalizarNombreArchivo(cfg.nombre.replace(/\.csv$/i, ''));
        const archivoMatch = archivos.find((f) => {
            const nombreNorm = normalizarNombreArchivo(f.name.replace(/\.csv$/i, ''));
            return nombreNorm.includes(esperadoNorm) || esperadoNorm.includes(nombreNorm);
        });

        if (archivoMatch) {
            const texto = await archivoMatch.text();
            datasets[cfg.clave] = await parseTextoCSV(texto, cfg.separadorColumna, cfg.clave);
            cargados.push(archivoMatch.name);
        } else {
            datasets[cfg.clave] = [];
        }
    }

    return { datasets, cargados };
}
