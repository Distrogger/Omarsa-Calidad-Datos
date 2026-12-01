/**
 * Utilidades numéricas y de formato según el separador decimal de cada archivo.
 */

export function parseNum(val, separadorDecimal = '.') {
    if (typeof val === 'number') {
        return Number.isNaN(val) ? 0 : val;
    }
    if (val === undefined || val === null) {
        return 0;
    }

    let limpio = val.toString()
        .replace(/%/g, '')
        .replace(/\$/g, '')
        .replace(/["']/g, '')
        .trim();

    if (limpio === '' || limpio === '-') {
        return 0;
    }

    if (separadorDecimal === ',') {
        limpio = limpio.replace(/\./g, '').replace(/,/g, '.');
    } else {
        limpio = limpio.replace(/,/g, '');
    }

    const numero = parseFloat(limpio);
    return Number.isNaN(numero) ? 0 : numero;
}

export function formatearLibras(valor) {
    const num = Number.isFinite(valor) ? valor : 0;
    return num.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function formatearMoneda(valor) {
    const num = Number.isFinite(valor) ? valor : 0;
    return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatearPorcentaje(valor, decimales = 1) {
    const num = Number.isFinite(valor) ? valor : 0;
    return `${num.toFixed(decimales)}%`;
}

export function formatearHorasMinutos(hrs) {
    if (hrs === null || hrs === undefined || Number.isNaN(hrs)) {
        return '-';
    }
    const totalMins = Math.round(hrs * 60);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
}
