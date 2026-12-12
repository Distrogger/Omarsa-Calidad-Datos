/**
 * Cruce por Lote de las fuentes de datos, regla de Clase D por combustible/otro,
 * cubo de Rechazo/Cola, cálculo de % Cola/Rechazo sobre Libras Procesadas,
 * normalización estricta [0-100%] para Calidad Física (% Fresco y Sano),
 * extracción de Talla / Gramaje por lote, origen Camaronera, Recepción FIFO, SO2 y Bloqueos.
 */

import { CONFIG_ARCHIVOS } from '../config.js';
import { parseNum } from '../util/numeros.js';
import { cleanLoteKey, getVal } from '../util/texto.js';
import {
    parseFechaLlegada,
    detectUSDateFormat,
    buildConsolidatedTimestamp,
    alignProcessChronology
} from '../util/fechas.js';
import { normalizeCamaroneraName, resolveCamaronera, clasificarOrigenCamaronera } from './camaroneras.js';
import { obtenerRangoPPM } from '../paginas/pagina4.js';

function crearLoteBase(loteId) {
    return {
        Lote: loteId,
        Fecha_Llegada: '',
        Fecha_Display: '-',
        Fecha_Obj: null,
        Camaronera: 'Desconocida',
        Origen_Camaronera: 'DESCONOCIDO',
        Tipo_Tratamiento: 'NO_ESPECIFICADO',
        Tipo_Cosecha_Codigo: '',
        Piscina: '-',
        Talla_Display: '-',
        Gramaje_Prom: 0,
        Libras_Recibidas: 0,
        Libras_Procesadas: 0,
        Basura: 0,
        Rechazo: 0,
        Valor_Total: 0,
        Tiene_Liquidacion: false,
        Clases: { A: 0, B: 0, C: 0, D: 0, RECHAZO: 0 },
        Clasificacion_Final: 'N/A',
        Calidad: {
            lbs_muestra: 0,
            fresco_sano_pond: 0,
            metabisulfito_pond: 0,
            flacido_pond: 0,
            cab_floja_pond: 0,
            cab_desprendida_pond: 0,
            melanosis_pond: 0,
            mancha_leve_pond: 0,
            mancha_fuerte_pond: 0,
            hongo_leve_pond: 0,
            hepatopancreas_pond: 0,
            cabeza_naranja_pond: 0,
            mudado_pond: 0
        },
        Sabores: {
            lbs_muestra: 0,
            caracteristico_pond: 0,
            caracteristico_cola_pond: 0,
            tierra_pond: 0,
            combustible_pond: 0,
            combustible_cola_pond: 0,
            choclo_pond: 0,
            gallinaza_pond: 0,
            mangle_pond: 0,
            tml: 0,
            tl: 0,
            tf: 0,
            cml: 0,
            cl: 0,
            cf: 0
        },
        Branquias: {
            boml: null,
            bol: null,
            bof: null,
            total: null,
            tiene_dato: false
        }
    };
}

function normalizarPct0a100(rawVal, decSep) {
    if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') return 0;
    let val = parseNum(rawVal, decSep);
    if (!Number.isFinite(val) || val <= 0) return 0;
    if (val > 0 && val <= 1) {
        val = val * 100;
    }
    while (val > 100 && val <= 10000) {
        val = val / 10;
    }
    return Math.min(100, Math.max(0, val));
}

function asignarFechaRespaldo(loteObj, fechaParsed) {
    if (!fechaParsed || !fechaParsed.iso) return;
    if (!loteObj.Fecha_Llegada) {
        loteObj.Fecha_Llegada = fechaParsed.iso;
        loteObj.Fecha_Display = fechaParsed.display;
        loteObj.Fecha_Obj = fechaParsed.dateObj;
    }
}

function normalizarClaveCol(str) {
    return String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function leerSumaSabor(row, decSep, incluirPalabras, excluirPalabras = []) {
    const exacta = getVal(row, incluirPalabras);
    if (exacta !== undefined && exacta !== null && String(exacta).trim() !== '') {
        return parseNum(exacta, decSep);
    }

    const req = incluirPalabras.map(normalizarClaveCol).filter(Boolean);
    const exc = excluirPalabras.map(normalizarClaveCol).filter(Boolean);
    let suma = 0;

    for (const [k, v] of Object.entries(row || {})) {
        const nk = normalizarClaveCol(k);
        if (!nk.startsWith('sabor ')) continue;
        if (req.every((tok) => nk.includes(tok)) && !exc.some((tok) => nk.includes(tok))) {
            suma += parseNum(v, decSep);
        }
    }
    return suma;
}

function formatearHoraCorta(dt) {
    if (!dt || Number.isNaN(dt.getTime())) return '-';
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

function extraerConvoysDeFila(row, fechaBase, usRec, decRec) {
    const keys = Object.keys(row || {});
    const convoys = [];

    for (let idx = 1; idx <= 6; idx++) {
        const hrCol = keys.find((k) => normalizarClaveCol(k) === `hr lleg ${idx}`);
        if (!hrCol) continue;
        const hrRaw = row[hrCol];
        if (hrRaw === undefined || hrRaw === null || String(hrRaw).trim() === '') continue;

        let lbsVal = 0;
        const convoyNamed = keys.find((k) => normalizarClaveCol(k) === `convoy ${idx}`);
        if (convoyNamed) {
            lbsVal = parseNum(row[convoyNamed], decRec);
        } else {
            const colPos = keys.indexOf(hrCol);
            if (colPos >= 0 && colPos + 1 < keys.length) {
                const nextKey = keys[colPos + 1];
                const nkNext = normalizarClaveCol(nextKey);
                if (!nkNext.startsWith('hr lleg') && !nkNext.includes('total')) {
                    lbsVal = parseNum(row[nextKey], decRec);
                }
            }
        }

        const dtRaw = buildConsolidatedTimestamp(fechaBase, hrRaw, usRec);
        if (dtRaw || lbsVal > 0) {
            convoys.push({
                num: idx,
                hrRaw: String(hrRaw).trim(),
                dtLlegada: dtRaw,
                libras: lbsVal
            });
        }
    }
    return convoys;
}

function parseFechaHoraTallado(dateStr) {
    if (!dateStr) return null;
    const clean = String(dateStr).trim();
    const matchDMY = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (matchDMY) {
        const [, d, m, y, hh = 0, mm = 0, ss = 0] = matchDMY;
        return new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    }
    const parsed = new Date(clean);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function obtenerFechaAnalisisTallado(row) {
    if (!row) return '';
    for (const [k, v] of Object.entries(row)) {
        const nk = normalizarClaveCol(k);
        if (nk.includes('analisis') && v !== undefined && v !== null && String(v).trim() !== '') {
            return String(v).trim();
        }
    }
    const respaldo = getVal(row, ['Fecha y hora de creación', 'Fecha y hora de creacion']);
    return respaldo ? String(respaldo).trim() : '';
}

function clasificarTipoCosecha(codigoRaw) {
    const code = (codigoRaw || '').trim().toUpperCase();
    if (code === 'CVV' || code === 'CV/SS' || code.includes('CV')) {
        return {
            categoria: 'PLANTA',
            tratamientoGlobal: 'VIVO_PLANTA',
            etiqueta: 'Vivo / Tratado en Planta'
        };
    }
    if (code === 'CS') {
        return {
            categoria: 'FINCA',
            tratamientoGlobal: 'CAMARONERA',
            etiqueta: 'Tratado en Camaronera (CS)'
        };
    }
    if (code === 'SS') {
        return {
            categoria: 'SS',
            tratamientoGlobal: 'CAMARONERA',
            etiqueta: 'Sin Sulfito Camaronera (SS)'
        };
    }
    return {
        categoria: 'OTRO',
        tratamientoGlobal: 'NO_ESPECIFICADO',
        etiqueta: code || 'No especificado'
    };
}

function procesarBloqueos(matrix, consolidadoMap) {
    if (!Array.isArray(matrix) || !matrix.length) {
        return { registros: [], maxFecha: new Date(), totalPeso: 0 };
    }

    let headerIdx = -1;
    for (let i = 0; i < Math.min(matrix.length, 15); i++) {
        const rowStr = (matrix[i] || []).map((c) => String(c || '').trim().toUpperCase());
        if (rowStr.includes('LOTE') || rowStr.includes('SUMA DE PESOTOTAL') || rowStr.includes('PESOTOTAL')) {
            headerIdx = i;
            break;
        }
    }
    if (headerIdx === -1) headerIdx = 0;

    const headers = matrix[headerIdx].map((h, idx) => String(h || `COL_${idx}`).trim());
    const findCol = (...cands) => {
        for (const c of cands) {
            const idx = headers.findIndex((h) => h.toUpperCase() === c.toUpperCase());
            if (idx !== -1) return idx;
        }
        return -1;
    };

    const idxConfig   = findCol('CONFIG');
    const idxCliente  = findCol('CLIENTE');
    const idxOp       = findCol('OP');
    const idxLote     = findCol('LOTE');
    const idxTalla    = findCol('TALLA');
    const idxProceso  = findCol('PROCESO');
    const idxProducto = findCol('PRODUCTO');
    const idxMotivo   = findCol('MOTIVO_BLOQUEO', 'MOTIVO BLOQUEO');
    const idxObs      = findCol('OBSERVACION_BLOQUEO', 'OBSERVACION BLOQUEO');
    const idxFecha    = findCol('FECHA_PRODUCCION_ALTA', 'FECHA PRODUCCION ALTA', 'FECHA');
    const idxMaster   = findCol('CUENTA DE MASTER', 'MASTER', 'MASTERS');
    const idxPeso     = findCol('SUMA DE PESOTOTAL', 'PESOTOTAL', 'PESO TOTAL', 'PESO');

    const decBloq = CONFIG_ARCHIVOS.bloqueos?.separadorDecimal || '.';
    let lastConfig = '', lastCliente = '', lastOp = '', lastTalla = '', lastProceso = '', lastProducto = '';
    const registros = [];
    let maxDt = null;

    for (let r = headerIdx + 1; r < matrix.length; r++) {
        const row = matrix[r];
        if (!row || row.every((c) => c === null || c === undefined || String(c).trim() === '')) continue;

        const firstCell = String(row[0] || '').trim().toLowerCase();
        if (firstCell.startsWith('total general') || firstCell === 'total') continue;

        const pesoRaw = idxPeso >= 0 ? String(row[idxPeso] || '').trim() : '';
        const mastersRaw = idxMaster >= 0 ? String(row[idxMaster] || '').trim() : '';
        const fechaRaw = idxFecha >= 0 ? String(row[idxFecha] || '').trim() : '';

        const peso = pesoRaw ? parseNum(pesoRaw, decBloq) : NaN;
        const masters = mastersRaw ? parseNum(mastersRaw, decBloq) : NaN;
        const fParsed = fechaRaw ? parseFechaLlegada(fechaRaw, false) : { iso: '', dateObj: null };

        if (Number.isNaN(peso) && Number.isNaN(masters) && !fParsed.iso) continue;

        if (idxConfig >= 0 && String(row[idxConfig] || '').trim()) lastConfig = String(row[idxConfig]).trim();
        if (idxCliente >= 0 && String(row[idxCliente] || '').trim()) lastCliente = String(row[idxCliente]).trim();
        if (idxOp >= 0 && String(row[idxOp] || '').trim()) lastOp = String(row[idxOp]).trim();

        const rawTalla = idxTalla >= 0 ? String(row[idxTalla] || '').trim() : '';
        const rawProc  = idxProceso >= 0 ? String(row[idxProceso] || '').trim() : '';
        const rawProd  = idxProducto >= 0 ? String(row[idxProducto] || '').trim() : '';

        if (rawTalla && rawTalla.toLowerCase() !== '(en blanco)') lastTalla = rawTalla;
        if (rawProc  && rawProc.toLowerCase() !== '(en blanco)')  lastProceso = rawProc;
        if (rawProd  && rawProd.toLowerCase() !== '(en blanco)')  lastProducto = rawProd;

        const loteRaw = idxLote >= 0 ? String(row[idxLote] || '').trim() : '';
        const loteKey = (!loteRaw || loteRaw.toLowerCase() === 'nan' || loteRaw.toLowerCase() === '(en blanco)')
            ? 'SIN LOTE'
            : cleanLoteKey(loteRaw);

        const loteInfo = loteKey !== 'SIN LOTE' ? consolidadoMap.get(loteKey) : null;
        const camName = loteInfo ? loteInfo.Camaronera : 'NO IDENTIFICADA';

        let tallaNorm = (rawTalla || lastTalla || 'SIN TALLA').toUpperCase();
        if (tallaNorm === 'PEUQEÑO') tallaNorm = 'PEQUEÑO';

        let procesoNorm = (rawProc || lastProceso || 'SIN PROCESO').toUpperCase();
        if (procesoNorm === 'HOSO ENTERO') procesoNorm = 'ENTERO HOSO';

        if (fParsed.dateObj && (!maxDt || fParsed.dateObj > maxDt)) maxDt = fParsed.dateObj;

        registros.push({
            Lote: loteKey,
            hasLote: loteKey !== 'SIN LOTE',
            Camaronera: camName,
            Origen_Camaronera: loteInfo ? loteInfo.Origen_Camaronera : clasificarOrigenCamaronera(camName),
            Tipo_Tratamiento: loteInfo ? loteInfo.Tipo_Tratamiento : 'NO_ESPECIFICADO',
            Clasificacion_Final: loteInfo ? loteInfo.Clasificacion_Final : 'N/A',
            Fecha_Llegada: fParsed.iso,
            fechaStr: fParsed.iso,
            fechaObj: fParsed.dateObj,
            mes: fParsed.iso ? fParsed.iso.slice(0, 7) : 'SIN FECHA',
            config: lastConfig || 'SIN CONFIG',
            cliente: lastCliente || 'SIN CLIENTE',
            op: lastOp || 'SIN OP',
            talla: tallaNorm,
            proceso: procesoNorm,
            producto: rawProd || lastProducto || 'SIN PRODUCTO',
            motivo: idxMotivo >= 0 ? String(row[idxMotivo] || '').trim() : '',
            observacion: idxObs >= 0 ? String(row[idxObs] || '').trim() : '',
            masters: Number.isNaN(masters) ? 0 : masters,
            peso: Number.isNaN(peso) ? 0 : peso,
            diasRetenido: 0
        });
    }

    const corte = maxDt || new Date();
    let totalPeso = 0;
    for (const reg of registros) {
        totalPeso += reg.peso;
        if (reg.fechaObj) {
            reg.diasRetenido = Math.max(0, Math.round((corte - reg.fechaObj) / 86400000));
        }
    }

    return { registros, maxFecha: corte, totalPeso };
}

export function consolidarDatos(datasets) {
    const decLiq = CONFIG_ARCHIVOS.liquidaciones.separadorDecimal;
    const decSab = CONFIG_ARCHIVOS.sabores.separadorDecimal;
    const decMet = CONFIG_ARCHIVOS.metabisulfito.separadorDecimal;
    const decBra = CONFIG_ARCHIVOS.branquias.separadorDecimal;
    const decRec = CONFIG_ARCHIVOS.recepcion.separadorDecimal;
    const decTal = CONFIG_ARCHIVOS.tallado?.separadorDecimal || '.';

    const liqRows = datasets.liquidaciones || [];
    const sabRows = datasets.sabores || [];
    const metRows = datasets.metabisulfito || [];
    const braRows = datasets.branquias || [];
    const recRows = datasets.recepcion || [];
    const talRows = datasets.tallado || [];

    const usSab = detectUSDateFormat(sabRows, ['Fecha de llegada', 'Fecha llegada a planta', 'Fecha llegada']);
    const usMet = detectUSDateFormat(metRows, ['Fecha de llegada']);
    const usRec = detectUSDateFormat(recRows, ['FECHA']);

    const lotesMap = new Map();
    const metaPorLote = new Map();
    const tallasPorLote = new Map();
    const gramajePorLote = new Map();

    const registrarTallaLote = (loteId, tallaRaw, peso = 1) => {
        const t = String(tallaRaw || '').trim().toUpperCase();
        if (!t || t === '-' || t === 'NAN' || t === '(EN BLANCO)' || t === 'SIN TALLA') return;
        if (!tallasPorLote.has(loteId)) tallasPorLote.set(loteId, new Map());
        const m = tallasPorLote.get(loteId);
        m.set(t, (m.get(t) || 0) + (peso > 0 ? peso : 1));
    };

    // 1. Pre-indexar metadatos de Sabores, Metabisulfito, Recepción y Tallado
    sabRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId) return;
        const fechaRaw = getVal(row, ['Fecha de llegada', 'Fecha llegada a planta', 'Fecha llegada']);
        const fParsed = parseFechaLlegada(fechaRaw, usSab);
        const camRaw = getVal(row, ['Camaronera', 'Proveedor']);
        const pisRaw = getVal(row, ['Piscina']);
        const lbsRaw = parseNum(getVal(row, ['Libras recibidas total', 'Libras recibidas']), decSab);
        const tallaRaw = getVal(row, ['Talla', 'Talla Comercial', 'Calibre', 'Tamaño']);
        if (tallaRaw) registrarTallaLote(loteId, tallaRaw, lbsRaw || 1);

        if (!metaPorLote.has(loteId)) metaPorLote.set(loteId, {});
        const m = metaPorLote.get(loteId);
        if (!m.saborCam && camRaw) m.saborCam = camRaw.toString().trim();
        if (!m.saborPis && pisRaw) m.saborPis = pisRaw.toString().trim();
        if (!m.fecha && fParsed.iso) m.fecha = fParsed;
        if (!m.lbsRespaldo && lbsRaw > 0) m.lbsRespaldo = lbsRaw;
    });

    metRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId) return;
        const fParsed = parseFechaLlegada(getVal(row, ['Fecha de llegada']), usMet);
        const camRaw = getVal(row, ['Camaronera']);
        const pisRaw = getVal(row, ['Piscina']);
        const lbsRaw = parseNum(getVal(row, ['Libras recibidas']), decMet);
        const tallaRaw = getVal(row, ['Talla', 'Talla Comercial', 'Calibre', 'Tamaño']);
        if (tallaRaw) registrarTallaLote(loteId, tallaRaw, lbsRaw || 1);

        if (!metaPorLote.has(loteId)) metaPorLote.set(loteId, {});
        const m = metaPorLote.get(loteId);
        if (!m.metCam && camRaw) m.metCam = camRaw.toString().trim();
        if (!m.metPis && pisRaw) m.metPis = pisRaw.toString().trim();
        if (!m.fecha && fParsed.iso) m.fecha = fParsed;
        if (!m.lbsRespaldo && lbsRaw > 0) m.lbsRespaldo = lbsRaw;
    });

    recRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['LOTE', 'Lote']));
        if (!loteId) return;
        const fParsed = parseFechaLlegada(getVal(row, ['FECHA']), usRec);
        const provRaw = getVal(row, ['PROVEEDOR']);
        const pisRaw = getVal(row, ['PISCINA', 'PISC']);
        const lbsRec = parseNum(getVal(row, ['TOTAL RECIBIDO']), decRec);
        const tallaRaw = getVal(row, ['TALLA', 'Talla', 'TALLA COMERCIAL', 'CALIBRE', 'GRAMAJE']);
        if (tallaRaw) registrarTallaLote(loteId, tallaRaw, lbsRec || 1);

        if (!metaPorLote.has(loteId)) metaPorLote.set(loteId, {});
        const m = metaPorLote.get(loteId);
        if (!m.recCam && provRaw) m.recCam = provRaw.toString().trim();
        if (!m.recPis && pisRaw) m.recPis = pisRaw.toString().trim();
        if (!m.fecha && fParsed.iso) m.fecha = fParsed;
        if (!m.lbsRespaldo && lbsRec > 0) m.lbsRespaldo = lbsRec;
    });

    const tratamientoPorLote = new Map();
    talRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId) return;

        const gramVal = parseNum(getVal(row, ['Gramaje']), decTal);
        if (!Number.isNaN(gramVal) && gramVal > 0) {
            if (!gramajePorLote.has(loteId)) gramajePorLote.set(loteId, { sum: 0, count: 0 });
            const gAcc = gramajePorLote.get(loteId);
            gAcc.sum += gramVal;
            gAcc.count += 1;
        }

        const tallaTal = getVal(row, ['Talla', 'Talla Comercial', 'Calibre']);
        if (tallaTal) registrarTallaLote(loteId, tallaTal, 1);

        const tipoCosecha = (getVal(row, ['Tipo de Cosecha']) || '').toString().trim();
        if (!tipoCosecha) return;
        const clasif = clasificarTipoCosecha(tipoCosecha);
        if (!tratamientoPorLote.has(loteId) || clasif.tratamientoGlobal !== 'NO_ESPECIFICADO') {
            tratamientoPorLote.set(loteId, {
                codigo: tipoCosecha,
                tratamientoGlobal: clasif.tratamientoGlobal
            });
        }
    });

    // 2. Procesar Liquidaciones (OMIPROD) sin duplicar cabecera del lote
    liqRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId) return;

        if (!lotesMap.has(loteId)) {
            lotesMap.set(loteId, crearLoteBase(loteId));
        }
        const l = lotesMap.get(loteId);
        l.Tiene_Liquidacion = true;

        const lbsRec = parseNum(getVal(row, ['Libras Recibidas']), decLiq);
        const lbsProc = parseNum(getVal(row, ['Libras Procesadas']), decLiq);
        const basura = parseNum(getVal(row, ['Basura']), decLiq);
        const rechazo = parseNum(getVal(row, ['Rechazo']), decLiq);
        const valorTotal = parseNum(getVal(row, ['Valor Total $']), decLiq);
        const lbsTot = parseNum(getVal(row, ['Libras Totales']), decLiq);
        const claseRaw = (getVal(row, ['Clase']) || '').toString().trim().toUpperCase();
        const mpLiq = (getVal(row, ['Materia Prima a liquidar']) || '').toString().trim().toUpperCase();
        const tallaLiq = getVal(row, ['Talla', 'Talla Comercial', 'Calibre', 'Tamaño', 'Descripcion Talla']);
        if (tallaLiq) registrarTallaLote(loteId, tallaLiq, lbsTot || lbsProc || 1);

        if (lbsRec > l.Libras_Recibidas) l.Libras_Recibidas = lbsRec;
        if (lbsProc > l.Libras_Procesadas) l.Libras_Procesadas = lbsProc;
        if (basura > l.Basura) l.Basura = basura;
        if (rechazo > l.Rechazo) l.Rechazo = rechazo;

        l.Valor_Total += valorTotal;

        const liqCam = (getVal(row, ['Camaronera']) || '').toString().trim();
        const liqPis = (getVal(row, ['Piscina']) || '').toString().trim();
        const meta = metaPorLote.get(loteId) || {};

        l.Camaronera = resolveCamaronera(
            meta.saborCam || liqCam,
            meta.saborPis || liqPis,
            meta.metCam || meta.recCam || liqCam,
            meta.metPis || meta.recPis || liqPis
        );
        l.Origen_Camaronera = clasificarOrigenCamaronera(l.Camaronera);
        l.Piscina = meta.saborPis || liqPis || meta.metPis || meta.recPis || '-';
        asignarFechaRespaldo(l, meta.fecha);

        if (mpLiq.includes('RECHAZO') || mpLiq.includes('COLA')) {
            l.Clases.RECHAZO += lbsTot;
        } else if (['A', 'B', 'C', 'D'].includes(claseRaw)) {
            l.Clases[claseRaw] += lbsTot;
        }
    });

    // 3. Incorporar/completar lotes presentes en Sabores, Metabisulfito o Recepción
    metaPorLote.forEach((meta, loteId) => {
        if (!lotesMap.has(loteId)) {
            const nuevo = crearLoteBase(loteId);
            nuevo.Camaronera = resolveCamaronera(
                meta.saborCam || meta.metCam || meta.recCam || '',
                meta.saborPis || meta.metPis || meta.recPis || '',
                meta.liqCam || '',
                meta.liqPis || ''
            );
            nuevo.Origen_Camaronera = clasificarOrigenCamaronera(nuevo.Camaronera);
            nuevo.Piscina = meta.saborPis || meta.metPis || meta.recPis || '-';
            if (meta.lbsRespaldo > 0) {
                nuevo.Libras_Recibidas = meta.lbsRespaldo;
            }
            asignarFechaRespaldo(nuevo, meta.fecha);
            lotesMap.set(loteId, nuevo);
        } else {
            const existente = lotesMap.get(loteId);
            existente.Origen_Camaronera = clasificarOrigenCamaronera(existente.Camaronera);
            if (existente.Libras_Recibidas <= 0 && meta.lbsRespaldo > 0) {
                existente.Libras_Recibidas = meta.lbsRespaldo;
            }
            asignarFechaRespaldo(existente, meta.fecha);
        }
    });

    // Asignar tipo de tratamiento y Talla / Gramaje a cada lote
    lotesMap.forEach((l, loteId) => {
        const trat = tratamientoPorLote.get(loteId);
        if (trat) {
            l.Tipo_Tratamiento = trat.tratamientoGlobal;
            l.Tipo_Cosecha_Codigo = trat.codigo;
        }

        const gAcc = gramajePorLote.get(loteId);
        if (gAcc && gAcc.count > 0) {
            l.Gramaje_Prom = gAcc.sum / gAcc.count;
        }

        const tMap = tallasPorLote.get(loteId);
        if (tMap && tMap.size > 0) {
            const ordenadas = Array.from(tMap.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([t]) => t);
            l.Talla_Display = ordenadas.slice(0, 3).join(', ');
        } else if (l.Gramaje_Prom > 0) {
            l.Talla_Display = `${l.Gramaje_Prom.toFixed(1)} g`;
        } else {
            l.Talla_Display = '-';
        }
    });

    // 4. Acumular Sabores (solo enteros para análisis de Página 2)
    const saborAcum = new Map();
    sabRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId || !lotesMap.has(loteId)) return;

        const lbs = parseNum(getVal(row, ['Libras recibidas total', 'Libras recibidas']), decSab) || 1;
        const car = parseNum(getVal(row, ['Sabor caracteristico %']), decSab);
        const carCola = parseNum(getVal(row, ['Sabor caracteristico cola %']), decSab);

        const tml = leerSumaSabor(row, decSab, ['tierra', 'entero', 'muy leve']);
        const tl = leerSumaSabor(row, decSab, ['tierra', 'entero', 'leve'], ['muy leve']);
        const tf = leerSumaSabor(row, decSab, ['tierra', 'entero', 'fuerte']);
        const tierraTotal = tml + tl + tf;

        const cml = leerSumaSabor(row, decSab, ['combustible', 'entero', 'muy leve']) +
            leerSumaSabor(row, decSab, ['otro', 'entero', 'muy leve']);
        const cl = leerSumaSabor(row, decSab, ['combustible', 'entero', 'leve'], ['muy leve']) +
            leerSumaSabor(row, decSab, ['otro', 'entero', 'leve'], ['muy leve']);
        const cf = leerSumaSabor(row, decSab, ['combustible', 'entero', 'fuerte']) +
            leerSumaSabor(row, decSab, ['otro', 'entero', 'fuerte']);

        const combCola = leerSumaSabor(row, decSab, ['combustible', 'cola']) +
            leerSumaSabor(row, decSab, ['otro', 'cola']);

        const choclo = leerSumaSabor(row, decSab, ['choclo', 'entero']);
        const gallinaza = leerSumaSabor(row, decSab, ['gallinaza', 'entero']);
        const mangle = leerSumaSabor(row, decSab, ['mangle', 'entero']);

        const combustibleEntero = cml + cl + cf;

        if (!saborAcum.has(loteId)) {
            saborAcum.set(loteId, {
                lbs: 0, car: 0, carCola: 0, tierra: 0, comb: 0, combCola: 0,
                choclo: 0, gallinaza: 0, mangle: 0, tml: 0, tl: 0, tf: 0, cml: 0, cl: 0, cf: 0
            });
        }
        const acc = saborAcum.get(loteId);
        acc.lbs += lbs;
        acc.car += car * lbs;
        acc.carCola += carCola * lbs;
        acc.tierra += tierraTotal * lbs;
        acc.comb += combustibleEntero * lbs;
        acc.combCola += combCola * lbs;
        acc.choclo += choclo * lbs;
        acc.gallinaza += gallinaza * lbs;
        acc.mangle += mangle * lbs;
        acc.tml += tml * lbs;
        acc.tl += tl * lbs;
        acc.tf += tf * lbs;
        acc.cml += cml * lbs;
        acc.cl += cl * lbs;
        acc.cf += cf * lbs;
    });

    saborAcum.forEach((acc, loteId) => {
        const l = lotesMap.get(loteId);
        if (!l || acc.lbs <= 0) return;
        l.Sabores.lbs_muestra = acc.lbs;
        l.Sabores.caracteristico_pond = acc.car / acc.lbs;
        l.Sabores.caracteristico_cola_pond = acc.carCola / acc.lbs;
        l.Sabores.tierra_pond = acc.tierra / acc.lbs;
        l.Sabores.combustible_pond = acc.comb / acc.lbs;
        l.Sabores.combustible_cola_pond = acc.combCola / acc.lbs;
        l.Sabores.choclo_pond = acc.choclo / acc.lbs;
        l.Sabores.gallinaza_pond = acc.gallinaza / acc.lbs;
        l.Sabores.mangle_pond = acc.mangle / acc.lbs;
        l.Sabores.tml = acc.tml / acc.lbs;
        l.Sabores.tl = acc.tl / acc.lbs;
        l.Sabores.tf = acc.tf / acc.lbs;
        l.Sabores.cml = acc.cml / acc.lbs;
        l.Sabores.cl = acc.cl / acc.lbs;
        l.Sabores.cf = acc.cf / acc.lbs;
    });

    // 5. Acumular Calidad Física (Metabisulfito) con normalización estricta [0-100%] por fila
    const calAcum = new Map();
    metRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId || !lotesMap.has(loteId)) return;

        const lbsRaw = parseNum(getVal(row, ['Libras recibidas']), decMet);
        const lbs = lbsRaw > 0 ? lbsRaw : 1;

        const fresco = normalizarPct0a100(getVal(row, ['E. fresco y sano (%)', 'E. fresco y sano']), decMet);
        const meta = normalizarPct0a100(getVal(row, ['Porcentaje de metabisulfito (%)', 'Porcentaje de metabisulfito']), decMet);
        const flacido = normalizarPct0a100(getVal(row, ['E. flacido (%)', 'E. flacido']), decMet);
        const cabFloja = normalizarPct0a100(getVal(row, ['E. cabeza floja (%)', 'E. cabeza floja']), decMet);
        const cabDesp = normalizarPct0a100(getVal(row, ['E. cabeza desprendida (%)', 'E. cabeza desprendida', 'E. cabeza descolgada (%)', 'E. cabeza descolgada']), decMet);
        const melanosis = normalizarPct0a100(getVal(row, ['E. melanosis (%)', 'E. melanosis']), decMet);
        const manchaLeve = normalizarPct0a100(getVal(row, ['E. mancha leve (%)', 'E. mancha leve']), decMet);
        const manchaFuerte = normalizarPct0a100(getVal(row, ['E. mancha fuerte (%)', 'E. mancha fuerte']), decMet);
        const hongoLeve = normalizarPct0a100(getVal(row, ['E. hongo/bacteria leve (%)', 'E. hongo/bacteria leve']), decMet);
        const hepato = normalizarPct0a100(getVal(row, [
            'E. hepato páncreas reventado (%)',
            'E. hepato páncreas reventado',
            'E. hepato pancreas reventado (%)',
            'E. hepato pancreas reventado'
        ]), decMet);
        const cabNaranja = normalizarPct0a100(getVal(row, ['E. cabeza naranja (%)', 'E. cabeza naranja']), decMet);
        const mudado = normalizarPct0a100(getVal(row, ['E. mudado (%)', 'E. mudado']), decMet);

        if (!calAcum.has(loteId)) {
            calAcum.set(loteId, {
                lbs: 0, fresco: 0, meta: 0, flacido: 0, cabFloja: 0,
                cabDesp: 0, melanosis: 0, manchaLeve: 0, manchaFuerte: 0,
                hongoLeve: 0, hepato: 0, cabNaranja: 0, mudado: 0
            });
        }
        const acc = calAcum.get(loteId);
        acc.lbs += lbs;
        acc.fresco += fresco * lbs;
        acc.meta += meta * lbs;
        acc.flacido += flacido * lbs;
        acc.cabFloja += cabFloja * lbs;
        acc.cabDesp += cabDesp * lbs;
        acc.melanosis += melanosis * lbs;
        acc.manchaLeve += manchaLeve * lbs;
        acc.manchaFuerte += manchaFuerte * lbs;
        acc.hongoLeve += hongoLeve * lbs;
        acc.hepato += hepato * lbs;
        acc.cabNaranja += cabNaranja * lbs;
        acc.mudado += mudado * lbs;
    });

    calAcum.forEach((acc, loteId) => {
        const l = lotesMap.get(loteId);
        if (!l || acc.lbs <= 0) return;
        l.Calidad.lbs_muestra = acc.lbs;
        l.Calidad.fresco_sano_pond = Math.min(100, acc.fresco / acc.lbs);
        l.Calidad.metabisulfito_pond = Math.min(100, acc.meta / acc.lbs);
        l.Calidad.flacido_pond = Math.min(100, acc.flacido / acc.lbs);
        l.Calidad.cab_floja_pond = Math.min(100, acc.cabFloja / acc.lbs);
        l.Calidad.cab_desprendida_pond = Math.min(100, acc.cabDesp / acc.lbs);
        l.Calidad.melanosis_pond = Math.min(100, acc.melanosis / acc.lbs);
        l.Calidad.mancha_leve_pond = Math.min(100, acc.manchaLeve / acc.lbs);
        l.Calidad.mancha_fuerte_pond = Math.min(100, acc.manchaFuerte / acc.lbs);
        l.Calidad.hongo_leve_pond = Math.min(100, acc.hongoLeve / acc.lbs);
        l.Calidad.hepatopancreas_pond = Math.min(100, acc.hepato / acc.lbs);
        l.Calidad.cabeza_naranja_pond = Math.min(100, acc.cabNaranja / acc.lbs);
        l.Calidad.mudado_pond = Math.min(100, acc.mudado / acc.lbs);
    });

    // 6. Incorporar Branquias Oscuras (individual y unificada)
    braRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId || !lotesMap.has(loteId)) return;
        const l = lotesMap.get(loteId);
        const boml = parseNum(getVal(row, ['BOML (Muy Leve %)', 'BOML']), decBra);
        const bol = parseNum(getVal(row, ['BOL (Leve %)', 'BOL']), decBra);
        const bof = parseNum(getVal(row, ['BOF (Fuerte %)', 'BOF']), decBra);
        l.Branquias.boml = boml;
        l.Branquias.bol = bol;
        l.Branquias.bof = bof;
        l.Branquias.total = boml + bol + bof;
        l.Branquias.tiene_dato = true;
    });

    // 7. Calcular clasificación final y porcentajes cerrando al 100%
    const consolidadoMap = new Map();
    const consolidado = Array.from(lotesMap.values()).map((l) => {
        const sumaClasesBase = l.Clases.A + l.Clases.B + l.Clases.C + l.Clases.D;
        let clasif = 'N/A';

        if (l.Sabores.combustible_pond > 0 || l.Sabores.combustible_cola_pond > 0) {
            clasif = 'D';
        } else if (sumaClasesBase > 0) {
            const entries = [
                ['A', l.Clases.A],
                ['B', l.Clases.B],
                ['C', l.Clases.C],
                ['D', l.Clases.D]
            ].sort((a, b) => b[1] - a[1]);
            clasif = entries[0][0];
        }

        const lbsColaRechazo = l.Clases.RECHAZO > 0 ? l.Clases.RECHAZO : l.Rechazo;
        const baseProc = l.Libras_Procesadas > 0
            ? l.Libras_Procesadas
            : (sumaClasesBase + lbsColaRechazo);

        let pctA = baseProc > 0 ? (l.Clases.A / baseProc) * 100 : 0;
        let pctB = baseProc > 0 ? (l.Clases.B / baseProc) * 100 : 0;
        let pctC = baseProc > 0 ? (l.Clases.C / baseProc) * 100 : 0;
        let pctD = baseProc > 0 ? (l.Clases.D / baseProc) * 100 : 0;
        let pctColaRechazo = baseProc > 0 ? (lbsColaRechazo / baseProc) * 100 : 0;
        let pctNoAsignado = 0;

        const sumaCinco = pctA + pctB + pctC + pctD + pctColaRechazo;
        if (baseProc > 0) {
            if (sumaCinco > 100.01) {
                const factor = 100 / sumaCinco;
                pctA *= factor;
                pctB *= factor;
                pctC *= factor;
                pctD *= factor;
                pctColaRechazo *= factor;
                pctNoAsignado = 0;
            } else {
                pctNoAsignado = Math.max(0, 100 - sumaCinco);
            }
        }

        const loteFinal = {
            ...l,
            Clasificacion_Final: clasif,
            Porcentajes_Procesadas: {
                A: pctA,
                B: pctB,
                C: pctC,
                D: pctD,
                ColaRechazo: pctColaRechazo,
                NoAsignado: pctNoAsignado
            }
        };
        consolidadoMap.set(l.Lote, loteFinal);
        return loteFinal;
    });

    // 8. Procesar Recepción / Tiempos FIFO para Página 3
    const filasPorLote = new Map();
    recRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['LOTE', 'Lote']));
        if (!loteId) return;
        filasPorLote.set(loteId, (filasPorLote.get(loteId) || 0) + 1);
    });

    const soloRecepcion = [];
    const contadorFraccionLote = new Map();

    recRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['LOTE', 'Lote']));
        if (!loteId) return;

        const fechaRaw = getVal(row, ['FECHA']);
        const fParsed = parseFechaLlegada(fechaRaw, usRec);
        const provRaw = getVal(row, ['PROVEEDOR']);
        const pisRaw = getVal(row, ['PISCINA', 'PISC']);
        const turno = (getVal(row, ['TURNO']) || '-').toString().trim().toUpperCase();
        const totalRec = parseNum(getVal(row, ['TOTAL RECIBIDO']), decRec);
        const lbsDia = parseNum(getVal(row, ['LBS DIA']), decRec);
        const lbsNoche = parseNum(getVal(row, ['LBS NOCHE']), decRec);
        const lbsPatio = parseNum(getVal(row, ['LBS EN PATIO']), decRec);
        const lbsDesc = parseNum(getVal(row, ['LBS ENVIADAS A DESCABEZAR']), decRec);

        const dtLlegadaBase = buildConsolidatedTimestamp(fechaRaw, getVal(row, ['HORA LLEGA']), usRec);
        const dtProcDiaRaw = buildConsolidatedTimestamp(getVal(row, ['FECHA DE PROCESO']), getVal(row, ['HORA PROCESO']), usRec);
        const dtProcNocheRaw = buildConsolidatedTimestamp(getVal(row, ['FECHA DE PROCESO2']), getVal(row, ['HORA PROCESO2']), usRec);

        const dtProcDia = alignProcessChronology(dtProcDiaRaw, dtLlegadaBase);
        const dtProcNoche = alignProcessChronology(dtProcNocheRaw, dtLlegadaBase);

        const convoys = extraerConvoysDeFila(row, fechaRaw, usRec, decRec);
        const tieneDia = lbsDia > 0 || Boolean(dtProcDia);
        const tieneNoche = lbsNoche > 0 || Boolean(dtProcNoche);
        const multiplesFilas = (filasPorLote.get(loteId) || 0) > 1;
        const esFraccionado = convoys.length > 1 || (tieneDia && tieneNoche) || multiplesFilas;
        const flujo = esFraccionado ? 'FRACCIONADO' : 'DIRECTO';

        const loteCons = consolidadoMap.get(loteId);
        const camaroneraNorm = normalizeCamaroneraName(
            loteCons
                ? loteCons.Camaronera
                : resolveCamaronera(provRaw || '', pisRaw || '', '', '')
        );
        const origenCam = loteCons ? loteCons.Origen_Camaronera : clasificarOrigenCamaronera(camaroneraNorm);
        const tipoTrat = loteCons
            ? loteCons.Tipo_Tratamiento
            : (tratamientoPorLote.get(loteId)?.tratamientoGlobal || 'NO_ESPECIFICADO');

        const calcularEsperaContraProcesos = (dtLleg) => {
            if (!dtLleg) return { espera: null, dtProcRef: dtProcDia || dtProcNoche || null };
            const candidatos = [];
            if (dtProcDia && lbsDia > 0) candidatos.push({ dt: dtProcDia, lbs: lbsDia });
            if (dtProcNoche && lbsNoche > 0) candidatos.push({ dt: dtProcNoche, lbs: lbsNoche });
            if (candidatos.length === 0 && dtProcDia) candidatos.push({ dt: dtProcDia, lbs: totalRec || 1 });
            if (candidatos.length === 0 && dtProcNoche) candidatos.push({ dt: dtProcNoche, lbs: totalRec || 1 });

            if (candidatos.length === 0) return { espera: null, dtProcRef: null };

            const validos = candidatos
                .map((c) => {
                    const dtAligned = alignProcessChronology(c.dt, dtLleg) || c.dt;
                    const diff = Math.max(0, (dtAligned.getTime() - dtLleg.getTime()) / 3600000);
                    return { dt: dtAligned, lbs: Math.max(c.lbs, 0), diff };
                });

            const totalLbsPond = validos.reduce((acc, c) => acc + c.lbs, 0);
            const espera = totalLbsPond > 0
                ? validos.reduce((acc, c) => acc + (c.diff * c.lbs), 0) / totalLbsPond
                : validos[0].diff;

            return { espera, dtProcRef: validos[0].dt };
        };

        if (convoys.length > 1) {
            convoys.forEach((cv) => {
                const nFrac = (contadorFraccionLote.get(loteId) || 0) + 1;
                contadorFraccionLote.set(loteId, nFrac);

                const dtLleg = alignProcessChronology(cv.dtLlegada, dtLlegadaBase) || cv.dtLlegada || dtLlegadaBase;
                const { espera, dtProcRef } = calcularEsperaContraProcesos(dtLleg);
                const lbsEmbarque = cv.libras > 0 ? cv.libras : (totalRec / convoys.length);

                soloRecepcion.push({
                    Lote: loteId,
                    Fraccion_Label: `Tanda ${nFrac} (Convoy ${cv.num})`,
                    Hora_Llegada_Display: dtLleg ? formatearHoraCorta(dtLleg) : cv.hrRaw,
                    Hora_Proceso_Display: dtProcRef ? formatearHoraCorta(dtProcRef) : '-',
                    Fecha_Llegada: fParsed.iso,
                    Fecha_Display: fParsed.display,
                    Fecha_Obj: fParsed.dateObj,
                    Hora_Llegada_Obj: dtLleg,
                    Dia_Semana: dtLleg ? dtLleg.getDay() : null,
                    Hora_Bloque_2h: dtLleg ? Math.floor(dtLleg.getHours() / 2) * 2 : null,
                    Turno: turno,
                    Flujo: flujo,
                    Camaronera: camaroneraNorm,
                    Origen_Camaronera: origenCam,
                    Tipo_Tratamiento: tipoTrat,
                    Piscina: (pisRaw || '-').toString().trim() || '-',
                    Total_Recibido: lbsEmbarque,
                    Lbs_Dia: lbsDia,
                    Lbs_Noche: lbsNoche,
                    Lbs_Patio: lbsPatio,
                    Lbs_Descabezar: lbsDesc,
                    Espera_Horas: espera,
                    Calidad: loteCons ? loteCons.Calidad : crearLoteBase(loteId).Calidad,
                    Sabores: loteCons ? loteCons.Sabores : crearLoteBase(loteId).Sabores,
                    Clasificacion_Final: loteCons ? loteCons.Clasificacion_Final : 'N/A'
                });
            });
            return;
        }

        if (convoys.length <= 1 && tieneDia && tieneNoche && dtProcDia && dtProcNoche) {
            const dtLleg = convoys[0]?.dtLlegada || dtLlegadaBase;
            const hrLlegTxt = dtLleg ? formatearHoraCorta(dtLleg) : (convoys[0]?.hrRaw || '-');
            const tandas = [
                { turnoTanda: 'DIA', dtProc: dtProcDia, lbs: lbsDia > 0 ? lbsDia : totalRec / 2 },
                { turnoTanda: 'NOCHE', dtProc: dtProcNoche, lbs: lbsNoche > 0 ? lbsNoche : totalRec / 2 }
            ];

            tandas.forEach((t) => {
                const nFrac = (contadorFraccionLote.get(loteId) || 0) + 1;
                contadorFraccionLote.set(loteId, nFrac);
                const espera = dtLleg ? Math.max(0, (t.dtProc.getTime() - dtLleg.getTime()) / 3600000) : null;

                soloRecepcion.push({
                    Lote: loteId,
                    Fraccion_Label: `Tanda ${nFrac} (${t.turnoTanda})`,
                    Hora_Llegada_Display: hrLlegTxt,
                    Hora_Proceso_Display: formatearHoraCorta(t.dtProc),
                    Fecha_Llegada: fParsed.iso,
                    Fecha_Display: fParsed.display,
                    Fecha_Obj: fParsed.dateObj,
                    Hora_Llegada_Obj: dtLleg,
                    Dia_Semana: dtLleg ? dtLleg.getDay() : null,
                    Hora_Bloque_2h: dtLleg ? Math.floor(dtLleg.getHours() / 2) * 2 : null,
                    Turno: t.turnoTanda,
                    Flujo: flujo,
                    Camaronera: camaroneraNorm,
                    Origen_Camaronera: origenCam,
                    Tipo_Tratamiento: tipoTrat,
                    Piscina: (pisRaw || '-').toString().trim() || '-',
                    Total_Recibido: t.lbs,
                    Lbs_Dia: lbsDia,
                    Lbs_Noche: lbsNoche,
                    Lbs_Patio: lbsPatio,
                    Lbs_Descabezar: lbsDesc,
                    Espera_Horas: espera,
                    Calidad: loteCons ? loteCons.Calidad : crearLoteBase(loteId).Calidad,
                    Sabores: loteCons ? loteCons.Sabores : crearLoteBase(loteId).Sabores,
                    Clasificacion_Final: loteCons ? loteCons.Clasificacion_Final : 'N/A'
                });
            });
            return;
        }

        const nFrac = (contadorFraccionLote.get(loteId) || 0) + 1;
        contadorFraccionLote.set(loteId, nFrac);
        const dtLleg = convoys[0]?.dtLlegada || dtLlegadaBase;
        const { espera, dtProcRef } = calcularEsperaContraProcesos(dtLleg);
        const lbsEmbarque = (convoys[0]?.libras > 0 && totalRec <= 0) ? convoys[0].libras : totalRec;

        soloRecepcion.push({
            Lote: loteId,
            Fraccion_Label: esFraccionado ? `Tanda ${nFrac}` : 'Única',
            Hora_Llegada_Display: dtLleg ? formatearHoraCorta(dtLleg) : (convoys[0]?.hrRaw || '-'),
            Hora_Proceso_Display: dtProcRef ? formatearHoraCorta(dtProcRef) : '-',
            Fecha_Llegada: fParsed.iso,
            Fecha_Display: fParsed.display,
            Fecha_Obj: fParsed.dateObj,
            Hora_Llegada_Obj: dtLleg,
            Dia_Semana: dtLleg ? dtLleg.getDay() : null,
            Hora_Bloque_2h: dtLleg ? Math.floor(dtLleg.getHours() / 2) * 2 : null,
            Turno: turno,
            Flujo: flujo,
            Camaronera: camaroneraNorm,
            Origen_Camaronera: origenCam,
            Tipo_Tratamiento: tipoTrat,
            Piscina: (pisRaw || '-').toString().trim() || '-',
            Total_Recibido: lbsEmbarque,
            Lbs_Dia: lbsDia,
            Lbs_Noche: lbsNoche,
            Lbs_Patio: lbsPatio,
            Lbs_Descabezar: lbsDesc,
            Espera_Horas: espera,
            Calidad: loteCons ? loteCons.Calidad : crearLoteBase(loteId).Calidad,
            Sabores: loteCons ? loteCons.Sabores : crearLoteBase(loteId).Sabores,
            Clasificacion_Final: loteCons ? loteCons.Clasificacion_Final : 'N/A'
        });
    });

    // 9. Procesar Residuales SO2 / Tallado para Página 4
    const soloTallado = [];
    talRows.forEach((row, index) => {
        const resRaw = getVal(row, ['Resultado']);
        if (resRaw === undefined || resRaw === null || String(resRaw).trim() === '') return;
        const resVal = parseNum(resRaw, decTal);
        if (Number.isNaN(resVal)) return;

        const loteRaw = getVal(row, ['Lote', 'lote']);
        const loteId = cleanLoteKey(loteRaw) || (loteRaw ? String(loteRaw).trim() : 'Sin lote');
        const gramVal = parseNum(getVal(row, ['Gramaje']), decTal);

        const fechaTxtRaw = obtenerFechaAnalisisTallado(row);
        const fechaAnalisis = parseFechaHoraTallado(fechaTxtRaw);

        const tipoCosecha = (getVal(row, ['Tipo de Cosecha']) || 'Sin especificar').toString().trim();
        const clasif = clasificarTipoCosecha(tipoCosecha);
        const rangoObj = obtenerRangoPPM(resVal);

        const camRaw = (getVal(row, ['Nombre de camaronera', 'Camaronera']) || 'Sin especificar').toString().trim();
        const pisRaw = (getVal(row, ['Piscina']) || '-').toString().trim();
        const loteCons = consolidadoMap.get(loteId);

        const camaroneraFinal = normalizeCamaroneraName(
            loteCons
                ? loteCons.Camaronera
                : resolveCamaronera(camRaw, pisRaw, '', '')
        );

        let fechaISO = '';
        if (fechaAnalisis) {
            const y = fechaAnalisis.getFullYear();
            const m = String(fechaAnalisis.getMonth() + 1).padStart(2, '0');
            const d = String(fechaAnalisis.getDate()).padStart(2, '0');
            fechaISO = `${y}-${m}-${d}`;
        } else if (loteCons && loteCons.Fecha_Llegada) {
            fechaISO = loteCons.Fecha_Llegada;
        }

        soloTallado.push({
            id: `REG-${index + 1}`,
            Lote: loteId,
            placa: (getVal(row, ['Placa']) || '-').toString().trim() || '-',
            resultado: resVal,
            gramaje: gramVal,
            Camaronera: camaroneraFinal,
            Origen_Camaronera: loteCons ? loteCons.Origen_Camaronera : clasificarOrigenCamaronera(camaroneraFinal),
            Tipo_Tratamiento: clasif.tratamientoGlobal,
            piscina: pisRaw || '-',
            logistica: (getVal(row, ['Tipo de logística de pesca']) || 'Sin especificar').toString().trim(),
            turno: (getVal(row, ['TurnoEnum', 'Turno']) || 'Sin especificar').toString().trim(),
            metodo: (getVal(row, ['Método', 'Metodo']) || 'Sin especificar').toString().trim(),
            tipoCosecha,
            categoriaProceso: clasif.categoria,
            etiquetaProceso: clasif.etiqueta,
            rangoId: rangoObj.id,
            rangoLabel: rangoObj.label,
            rangoTipo: rangoObj.tipo,
            timestamp: fechaAnalisis ? fechaAnalisis.getTime() : 0,
            Fecha_Llegada: fechaISO,
            fechaTexto: fechaTxtRaw || (loteCons ? loteCons.Fecha_Display : '-'),
            Clasificacion_Final: loteCons ? loteCons.Clasificacion_Final : 'N/A',
            Porcentajes_Procesadas: loteCons ? loteCons.Porcentajes_Procesadas : null
        });
    });

    // 10. Procesar Lotes Bloqueados (BLOQUEOS.csv) para Página 5
    const soloBloqueos = procesarBloqueos(datasets.bloqueos, consolidadoMap);

    return {
        consolidado,
        soloRecepcion,
        soloTallado,
        soloBloqueos
    };
}
