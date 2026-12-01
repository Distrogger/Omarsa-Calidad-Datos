/**
 * Lectura de archivos CSV desde el servidor/repositorio o carga local mediante PapaParse.
 * Respeta el separador de columnas configurado para cada archivo.
 */

import { CONFIG_ARCHIVOS } from '../config.js';

function parseTextoCSV(texto, delimiter) {
    return new Promise((resolve) => {
        if (!window.Papa) {
            resolve([]);
            return;
        }
        window.Papa.parse(texto, {
            header: true,
            delimiter: delimiter || ';',
            skipEmptyLines: true,
            complete: (results) => resolve(results.data || []),
            error: () => resolve([])
        });
    });
}

async function fetchConRespaldo(rutas) {
    for (const ruta of rutas) {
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
                faltantesObligatorios.push(cfg.nombre);
            }
        }
    }

    return { datasets, faltantesObligatorios };
}

export async function cargarDatosDesdeArchivosLocales(fileList) {
    const mapaArchivos = new Map();
    Array.from(fileList || []).forEach((file) => {
        mapaArchivos.set(file.name.toLowerCase(), file);
    });

    const datasets = {};
    const cargados = [];

    for (const cfg of Object.values(CONFIG_ARCHIVOS)) {
        let archivoMatch = mapaArchivos.get(cfg.nombre.toLowerCase()) || null;
        if (!archivoMatch) {
            for (const ruta of cfg.rutas) {
                const base = ruta.replace(/^\.\//, '').toLowerCase();
                if (mapaArchivos.has(base)) {
                    archivoMatch = mapaArchivos.get(base);
                    break;
                }
            }
        }

        if (archivoMatch) {
            const texto = await archivoMatch.text();
            datasets[cfg.clave] = await parseTextoCSV(texto, cfg.separadorColumna);
            cargados.push(cfg.nombre);
        } else {
            datasets[cfg.clave] = [];
        }
    }

    return { datasets, cargados };
}
