/**
 * Cruce por Lote de las 5 fuentes de datos, regla de Clase D por combustible/otro,
 * cubo de Rechazo/Cola, cálculo de % Cola/Rechazo sobre Libras Procesadas y
 * columna No asignado para cerrar al 100%, más estructura aislada de Recepción FIFO.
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
import { normalizeCamaroneraName, resolveCamaronera } from './camaroneras.js';

function crearLoteBase(loteId) {
    return {
        Lote: loteId,
        Fecha_Llegada: '',
        Fecha_Display: '-',
        Fecha_Obj: null,
        Camaronera: 'Desconocida',
        Piscina: '-',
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
            hongo_leve_pond: 0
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
            tiene_dato: false
        }
    };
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

export function consolidarDatos(datasets) {
    const decLiq = CONFIG_ARCHIVOS.liquidaciones.separadorDecimal;
    const decSab = CONFIG_ARCHIVOS.sabores.separadorDecimal;
    const decMet = CONFIG_ARCHIVOS.metabisulfito.separadorDecimal;
    const decBra = CONFIG_ARCHIVOS.branquias.separadorDecimal;
    const decRec = CONFIG_ARCHIVOS.recepcion.separadorDecimal;

    const liqRows = datasets.liquidaciones || [];
    const sabRows = datasets.sabores || [];
    const metRows = datasets.metabisulfito || [];
    const braRows = datasets.branquias || [];
    const recRows = datasets.recepcion || [];

    const usSab = detectUSDateFormat(sabRows, ['Fecha de llegada', 'Fecha llegada a planta', 'Fecha llegada']);
    const usMet = detectUSDateFormat(metRows, ['Fecha de llegada']);
    const usRec = detectUSDateFormat(recRows, ['FECHA']);

    const lotesMap = new Map();
    const metaPorLote = new Map();

    // 1. Pre-indexar metadatos de Sabores, Metabisulfito y Recepción
    sabRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId) return;
        const fechaRaw = getVal(row, ['Fecha de llegada', 'Fecha llegada a planta', 'Fecha llegada']);
        const fParsed = parseFechaLlegada(fechaRaw, usSab);
        const camRaw = getVal(row, ['Camaronera', 'Proveedor']);
        const pisRaw = getVal(row, ['Piscina']);
        const lbsRaw = parseNum(getVal(row, ['Libras recibidas total', 'Libras recibidas']), decSab);

        if (!metaPorLote.has(loteId)) {
            metaPorLote.set(loteId, {});
        }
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

        if (!metaPorLote.has(loteId)) {
            metaPorLote.set(loteId, {});
        }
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
        const pisRaw = getVal(row, ['PISC']);
        const lbsRec = parseNum(getVal(row, ['TOTAL RECIBIDO']), decRec);

        if (!metaPorLote.has(loteId)) {
            metaPorLote.set(loteId, {});
        }
        const m = metaPorLote.get(loteId);
        if (!m.recCam && provRaw) m.recCam = provRaw.toString().trim();
        if (!m.recPis && pisRaw) m.recPis = pisRaw.toString().trim();
        if (!m.fecha && fParsed.iso) m.fecha = fParsed;
        if (!m.lbsRespaldo && lbsRec > 0) m.lbsRespaldo = lbsRec;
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

        // Valores de cabecera por lote (se repiten en cada fila de detalle)
        if (lbsRec > l.Libras_Recibidas) l.Libras_Recibidas = lbsRec;
        if (lbsProc > l.Libras_Procesadas) l.Libras_Procesadas = lbsProc;
        if (basura > l.Basura) l.Basura = basura;
        if (rechazo > l.Rechazo) l.Rechazo = rechazo;

        // Valores de detalle por talla/clase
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
            nuevo.Piscina = meta.saborPis || meta.metPis || meta.recPis || '-';
            if (meta.lbsRespaldo > 0) {
                nuevo.Libras_Recibidas = meta.lbsRespaldo;
            }
            asignarFechaRespaldo(nuevo, meta.fecha);
            lotesMap.set(loteId, nuevo);
        } else {
            const existente = lotesMap.get(loteId);
            if (existente.Libras_Recibidas <= 0 && meta.lbsRespaldo > 0) {
                existente.Libras_Recibidas = meta.lbsRespaldo;
            }
            asignarFechaRespaldo(existente, meta.fecha);
        }
    });

    // 4. Acumular Sabores (entero sobre base 100%, cola en su propia columna)
    const saborAcum = new Map();
    sabRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId || !lotesMap.has(loteId)) return;

        const lbs = parseNum(getVal(row, ['Libras recibidas total', 'Libras recibidas']), decSab) || 1;
        const car = parseNum(getVal(row, ['Sabor caracteristico %']), decSab);
        const carCola = parseNum(getVal(row, ['Sabor caracteristico cola %']), decSab);

        // Tierra entero (sin duplicar con cola)
        const tml = leerSumaSabor(row, decSab, ['tierra', 'entero', 'muy leve']);
        const tl = leerSumaSabor(row, decSab, ['tierra', 'entero', 'leve'], ['muy leve']);
        const tf = leerSumaSabor(row, decSab, ['tierra', 'entero', 'fuerte']);
        const tierraTotal = tml + tl + tf;

        // Combustible + Otro entero (sin duplicar con cola)
        const cml = leerSumaSabor(row, decSab, ['combustible', 'entero', 'muy leve']) +
            leerSumaSabor(row, decSab, ['otro', 'entero', 'muy leve']);
        const cl = leerSumaSabor(row, decSab, ['combustible', 'entero', 'leve'], ['muy leve']) +
            leerSumaSabor(row, decSab, ['otro', 'entero', 'leve'], ['muy leve']);
        const cf = leerSumaSabor(row, decSab, ['combustible', 'entero', 'fuerte']) +
            leerSumaSabor(row, decSab, ['otro', 'entero', 'fuerte']);

        // Combustible + Otro en cola
        const combCola = leerSumaSabor(row, decSab, ['combustible', 'cola']) +
            leerSumaSabor(row, decSab, ['otro', 'cola']);

        // Choclo, Gallinaza y Mangle entero
        const choclo = leerSumaSabor(row, decSab, ['choclo', 'entero']);
        const gallinaza = leerSumaSabor(row, decSab, ['gallinaza', 'entero']);
        const mangle = leerSumaSabor(row, decSab, ['mangle', 'entero']);

        const combustibleEntero = cml + cl + cf;

        if (!saborAcum.has(loteId)) {
            saborAcum.set(loteId, {
                lbs: 0,
                car: 0,
                carCola: 0,
                tierra: 0,
                comb: 0,
                combCola: 0,
                choclo: 0,
                gallinaza: 0,
                mangle: 0,
                tml: 0,
                tl: 0,
                tf: 0,
                cml: 0,
                cl: 0,
                cf: 0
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

    // 5. Acumular Calidad Física (Metabisulfito)
    const calAcum = new Map();
    metRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId || !lotesMap.has(loteId)) return;

        const lbs = parseNum(getVal(row, ['Libras recibidas']), decMet) || 1;
        const fresco = parseNum(getVal(row, ['E. fresco y sano (%)', 'E. fresco y sano']), decMet);
        const meta = parseNum(getVal(row, ['Porcentaje de metabisulfito (%)', 'Porcentaje de metabisulfito']), decMet);
        const flacido = parseNum(getVal(row, ['E. flacido (%)', 'E. flacido']), decMet);
        const cabFloja = parseNum(getVal(row, ['E. cabeza floja (%)', 'E. cabeza floja']), decMet);
        const cabDesp = parseNum(getVal(row, ['E. cabeza desprendida (%)', 'E. cabeza desprendida']), decMet);
        const melanosis = parseNum(getVal(row, ['E. melanosis (%)', 'E. melanosis']), decMet);
        const manchaLeve = parseNum(getVal(row, ['E. mancha leve (%)', 'E. mancha leve']), decMet);
        const manchaFuerte = parseNum(getVal(row, ['E. mancha fuerte (%)', 'E. mancha fuerte']), decMet);
        const hongoLeve = parseNum(getVal(row, ['E. hongo/bacteria leve (%)', 'E. hongo/bacteria leve']), decMet);

        if (!calAcum.has(loteId)) {
            calAcum.set(loteId, {
                lbs: 0, fresco: 0, meta: 0, flacido: 0, cabFloja: 0,
                cabDesp: 0, melanosis: 0, manchaLeve: 0, manchaFuerte: 0, hongoLeve: 0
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
    });

    calAcum.forEach((acc, loteId) => {
        const l = lotesMap.get(loteId);
        if (!l || acc.lbs <= 0) return;
        l.Calidad.lbs_muestra = acc.lbs;
        l.Calidad.fresco_sano_pond = acc.fresco / acc.lbs;
        l.Calidad.metabisulfito_pond = acc.meta / acc.lbs;
        l.Calidad.flacido_pond = acc.flacido / acc.lbs;
        l.Calidad.cab_floja_pond = acc.cabFloja / acc.lbs;
        l.Calidad.cab_desprendida_pond = acc.cabDesp / acc.lbs;
        l.Calidad.melanosis_pond = acc.melanosis / acc.lbs;
        l.Calidad.mancha_leve_pond = acc.manchaLeve / acc.lbs;
        l.Calidad.mancha_fuerte_pond = acc.manchaFuerte / acc.lbs;
        l.Calidad.hongo_leve_pond = acc.hongoLeve / acc.lbs;
    });

    // 6. Incorporar Branquias Oscuras
    braRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['Lote', 'lote']));
        if (!loteId || !lotesMap.has(loteId)) return;
        const l = lotesMap.get(loteId);
        l.Branquias.boml = parseNum(getVal(row, ['BOML (Muy Leve %)', 'BOML']), decBra);
        l.Branquias.bol = parseNum(getVal(row, ['BOL (Leve %)', 'BOL']), decBra);
        l.Branquias.bof = parseNum(getVal(row, ['BOF (Fuerte %)', 'BOF']), decBra);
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

    // 8. Procesar Recepción / Tiempos FIFO de forma aislada para Página 3
    const soloRecepcion = [];
    recRows.forEach((row) => {
        const loteId = cleanLoteKey(getVal(row, ['LOTE', 'Lote']));
        if (!loteId) return;

        const fParsed = parseFechaLlegada(getVal(row, ['FECHA']), usRec);
        const provRaw = getVal(row, ['PROVEEDOR']);
        const pisRaw = getVal(row, ['PISC']);
        const turno = (getVal(row, ['TURNO']) || '-').toString().trim().toUpperCase();
        const totalRec = parseNum(getVal(row, ['TOTAL RECIBIDO']), decRec);
        const lbsDia = parseNum(getVal(row, ['LBS DIA']), decRec);
        const lbsNoche = parseNum(getVal(row, ['LBS NOCHE']), decRec);
        const lbsPatio = parseNum(getVal(row, ['LBS EN PATIO']), decRec);
        const lbsDesc = parseNum(getVal(row, ['LBS ENVIADAS A DESCABEZAR']), decRec);

        const dtLlegada = buildConsolidatedTimestamp(getVal(row, ['FECHA']), getVal(row, ['HORA LLEGA']), usRec);
        const dtProcDiaRaw = buildConsolidatedTimestamp(getVal(row, ['FECHA DE PROCESO']), getVal(row, ['HORA PROCESO']), usRec);
        const dtProcNocheRaw = buildConsolidatedTimestamp(getVal(row, ['FECHA DE PROCESO2']), getVal(row, ['HORA PROCESO2']), usRec);

        const dtProcDia = alignProcessChronology(dtProcDiaRaw, dtLlegada);
        const dtProcNoche = alignProcessChronology(dtProcNocheRaw, dtLlegada);

        const tieneDia = lbsDia > 0 || Boolean(dtProcDia);
        const tieneNoche = lbsNoche > 0 || Boolean(dtProcNoche);
        const flujo = (tieneDia && tieneNoche) ? 'FRACCIONADO' : 'DIRECTO';

        let esperaHoras = null;
        if (dtLlegada) {
            const candidatos = [];
            if (dtProcDia && lbsDia > 0) candidatos.push({ dt: dtProcDia, lbs: lbsDia });
            if (dtProcNoche && lbsNoche > 0) candidatos.push({ dt: dtProcNoche, lbs: lbsNoche });
            if (candidatos.length === 0 && dtProcDia) candidatos.push({ dt: dtProcDia, lbs: totalRec || 1 });
            if (candidatos.length === 0 && dtProcNoche) candidatos.push({ dt: dtProcNoche, lbs: totalRec || 1 });

            if (candidatos.length > 0) {
                const totalLbsPond = candidatos.reduce((acc, c) => acc + Math.max(c.lbs, 0), 0);
                if (totalLbsPond > 0) {
                    const sumaHrsLbs = candidatos.reduce((acc, c) => {
                        const diff = (c.dt.getTime() - dtLlegada.getTime()) / 3600000;
                        return acc + (Math.max(0, diff) * Math.max(c.lbs, 0));
                    }, 0);
                    esperaHoras = sumaHrsLbs / totalLbsPond;
                }
            }
        }

        const loteCons = consolidadoMap.get(loteId);
        const camaroneraNorm = loteCons
            ? loteCons.Camaronera
            : resolveCamaronera(provRaw || '', pisRaw || '', '', '');

        soloRecepcion.push({
            Lote: loteId,
            Fecha_Llegada: fParsed.iso,
            Fecha_Display: fParsed.display,
            Fecha_Obj: fParsed.dateObj,
            Hora_Llegada_Obj: dtLlegada,
            Dia_Semana: dtLlegada ? dtLlegada.getDay() : null,
            Hora_Bloque_2h: dtLlegada ? Math.floor(dtLlegada.getHours() / 2) * 2 : null,
            Turno: turno,
            Flujo: flujo,
            Camaronera: normalizeCamaroneraName(camaroneraNorm),
            Piscina: (pisRaw || '-').toString().trim() || '-',
            Total_Recibido: totalRec,
            Lbs_Dia: lbsDia,
            Lbs_Noche: lbsNoche,
            Lbs_Patio: lbsPatio,
            Lbs_Descabezar: lbsDesc,
            Espera_Horas: esperaHoras,
            Calidad: loteCons ? loteCons.Calidad : crearLoteBase(loteId).Calidad,
            Sabores: loteCons ? loteCons.Sabores : crearLoteBase(loteId).Sabores,
            Clasificacion_Final: loteCons ? loteCons.Clasificacion_Final : 'N/A'
        });
    });

    return {
        consolidado,
        soloRecepcion
    };
}
