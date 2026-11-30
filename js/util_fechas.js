/**
 * Extracción, validación y formato de fechas y horas (rango operativo 2024-2030).
 */

import { RANGO_ANIOS_OPERATIVOS } from '../config.js';
import { getVal } from './texto.js';

export function isValidOperationalYear(year) {
    return year >= RANGO_ANIOS_OPERATIVOS.min && year <= RANGO_ANIOS_OPERATIVOS.max;
}

export function formatTimeHHMM(dt) {
    if (!dt || Number.isNaN(dt.getTime())) {
        return '-';
    }
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

export function extractDatesAndTimes(fechaRaw, horaRaw, preferUSFormat = false) {
    const dates = [];
    let times = [];

    if (fechaRaw !== undefined && fechaRaw !== null && fechaRaw.toString().trim() !== '') {
        const fStr = fechaRaw.toString().replace(/["']/g, '').trim();
        if (fStr === '0' || fStr === '0.0') {
            return { dates: [], times: [] };
        }

        if (!Number.isNaN(Number(fStr))) {
            const num = Number(fStr);
            if (num >= 44000 && num <= 49000) {
                const serial = Math.floor(num);
                const frac = num - serial;
                const utcMs = (serial - 25569) * 86400 * 1000;
                const tmp = new Date(utcMs);
                const y = tmp.getUTCFullYear();
                if (isValidOperationalYear(y)) {
                    dates.push(new Date(y, tmp.getUTCMonth(), tmp.getUTCDate(), 0, 0, 0));
                    if (frac > 0.00001) {
                        const secs = Math.round(frac * 86400);
                        times.push({
                            h: Math.floor(secs / 3600),
                            m: Math.floor((secs % 3600) / 60),
                            s: secs % 60
                        });
                    }
                }
            }
        } else {
            const matchesYMD = fStr.match(/\b(202[4-9]|2030)[\/\-](\d{1,2})[\/\-](\d{1,2})\b/g);
            if (matchesYMD) {
                matchesYMD.forEach((m) => {
                    const sep = m.includes('/') ? '/' : '-';
                    const p = m.split(sep);
                    const yyyy = parseInt(p[0], 10);
                    const mm = parseInt(p[1], 10) - 1;
                    const dd = parseInt(p[2], 10);
                    if (isValidOperationalYear(yyyy) && mm >= 0 && mm <= 11 && dd >= 1 && dd <= 31) {
                        const dObj = new Date(yyyy, mm, dd, 0, 0, 0);
                        if (!Number.isNaN(dObj.getTime())) {
                            dates.push(dObj);
                        }
                    }
                });
            } else {
                const matchesSlash = fStr.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](202[4-9]|2030|\d{2})/g);
                if (matchesSlash) {
                    matchesSlash.forEach((m) => {
                        const sep = m.includes('/') ? '/' : '-';
                        const p = m.split(sep);
                        const part1 = parseInt(p[0], 10);
                        const part2 = parseInt(p[1], 10);
                        let yyyy = parseInt(p[2], 10);
                        if (yyyy < 100) {
                            yyyy += 2000;
                        }
                        if (!isValidOperationalYear(yyyy)) {
                            return;
                        }

                        let dd;
                        let mm;
                        if (part2 > 12 && part1 <= 12) {
                            mm = part1 - 1;
                            dd = part2;
                        } else if (part1 > 12 && part2 <= 12) {
                            dd = part1;
                            mm = part2 - 1;
                        } else if (preferUSFormat) {
                            mm = part1 - 1;
                            dd = part2;
                        } else {
                            dd = part1;
                            mm = part2 - 1;
                        }

                        if (mm >= 0 && mm <= 11 && dd >= 1 && dd <= 31) {
                            const dObj = new Date(yyyy, mm, dd, 0, 0, 0);
                            if (!Number.isNaN(dObj.getTime())) {
                                dates.push(dObj);
                            }
                        }
                    });
                }
            }

            const inlineTimes = fStr.match(/\d{1,2}:\d{2}(?::\d{2})?/g);
            if (inlineTimes && times.length === 0) {
                inlineTimes.forEach((t) => {
                    const tp = t.split(':');
                    const hh = parseInt(tp[0], 10);
                    const mi = parseInt(tp[1], 10);
                    const ss = parseInt(tp[2], 10) || 0;
                    if (hh >= 0 && hh <= 23 && mi >= 0 && mi <= 59) {
                        times.push({ h: hh, m: mi, s: ss });
                    }
                });
            }
        }
    }

    if (horaRaw !== undefined && horaRaw !== null && horaRaw.toString().trim() !== '') {
        const hStr = horaRaw.toString().replace(/["']/g, '').trim();
        if (!Number.isNaN(Number(hStr))) {
            let frac = parseFloat(hStr);
            if (frac >= 1) {
                frac %= 1;
            }
            const totalSecs = Math.round(frac * 86400);
            times = [{
                h: Math.floor(totalSecs / 3600),
                m: Math.floor((totalSecs % 3600) / 60),
                s: totalSecs % 60
            }];
        } else {
            const matchesTime = hStr.match(/\d{1,2}:\d{2}(?::\d{2})?/g);
            if (matchesTime) {
                times = matchesTime.map((t) => {
                    const tp = t.split(':');
                    return {
                        h: parseInt(tp[0], 10) || 0,
                        m: parseInt(tp[1], 10) || 0,
                        s: parseInt(tp[2], 10) || 0
                    };
                });
            }
        }
    }

    return { dates, times };
}

export function buildConsolidatedTimestamp(fechaRaw, horaRaw, preferUSFormat = false) {
    const { dates, times } = extractDatesAndTimes(fechaRaw, horaRaw, preferUSFormat);
    if (dates.length === 0) {
        return null;
    }
    const dt = new Date(dates[0].getTime());
    if (times.length > 0) {
        dt.setHours(times[0].h, times[0].m, times[0].s || 0, 0);
    }
    return dt;
}

export function parseFechaLlegada(str, preferUSFormat = false) {
    if (!str) {
        return { iso: '', display: '-', dateObj: null };
    }
    const dt = buildConsolidatedTimestamp(str, null, preferUSFormat);
    if (dt && !Number.isNaN(dt.getTime()) && isValidOperationalYear(dt.getFullYear())) {
        const yyyy = dt.getFullYear();
        const mm = String(dt.getMonth() + 1).padStart(2, '0');
        const dd = String(dt.getDate()).padStart(2, '0');
        return {
            iso: `${yyyy}-${mm}-${dd}`,
            display: `${dd}/${mm}/${yyyy}`,
            dateObj: dt
        };
    }
    return { iso: '', display: '-', dateObj: null };
}

export function detectUSDateFormat(rows, keys) {
    let usEvidence = 0;
    let latamEvidence = 0;
    for (let i = 0; i < rows.length; i++) {
        const val = getVal(rows[i], keys);
        if (!val) continue;
        const m = val.toString().match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](202[4-9]|2030)/);
        if (m) {
            const p1 = parseInt(m[1], 10);
            const p2 = parseInt(m[2], 10);
            if (p2 > 12 && p1 <= 12) usEvidence++;
            if (p1 > 12 && p2 <= 12) latamEvidence++;
        }
    }
    return usEvidence > latamEvidence;
}

export function alignProcessChronology(dtProcesoRaw, dtReferencia) {
    if (!dtProcesoRaw || !dtReferencia) {
        return dtProcesoRaw;
    }
    const dt = new Date(dtProcesoRaw.getTime());
    let diffHrs = (dt.getTime() - dtReferencia.getTime()) / 3600000;

    let safetyDays = 0;
    while (diffHrs < -1 && safetyDays < 3) {
        dt.setDate(dt.getDate() + 1);
        diffHrs = (dt.getTime() - dtReferencia.getTime()) / 3600000;
        safetyDays++;
    }
    if (diffHrs < -1 || diffHrs > 72) {
        return null;
    }
    return dt;
}
