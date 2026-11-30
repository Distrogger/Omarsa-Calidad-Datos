/**
 * Utilidades de limpieza de claves de lote, lectura de columnas y escape HTML.
 */

export function cleanLoteKey(raw) {
    if (raw === undefined || raw === null) {
        return '';
    }
    let s = raw.toString().replace(/[\uFEFF\u200B"'\\]/g, '').trim();
    if (!s || s === '-' || s === '0') {
        return '';
    }
    if (/^\d+\.0+$/.test(s)) {
        s = s.replace(/\.0+$/, '');
    }
    return s;
}

export function getVal(row, possibleKeys) {
    if (!row || typeof row !== 'object') {
        return undefined;
    }
    const keysList = Array.isArray(possibleKeys) ? possibleKeys : [possibleKeys];
    for (const k of Object.keys(row)) {
        const cleanKey = k
            .replace(/[\uFEFF\u200B\u200C\u200D\u2028\u2029"'\\]/g, '')
            .trim()
            .toLowerCase();
        for (const pk of keysList) {
            if (cleanKey === pk.toLowerCase()) {
                return row[k];
            }
        }
    }
    return undefined;
}

export function escapeHtml(text) {
    if (text === undefined || text === null) {
        return '';
    }
    return text.toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
