/**
 * Cálculos puros para la Página 3: Tiempos de Espera FIFO,
 * mapa de calor por día y franja de 2 horas, regresión lineal y tabla detallada.
 */

import { UMBRALES } from '../config.js';

const DIAS_SEMANA = [
    { idx: 1, nombre: 'Lunes' },
    { idx: 2, nombre: 'Martes' },
    { idx: 3, nombre: 'Miércoles' },
    { idx: 4, nombre: 'Jueves' },
    { idx: 5, nombre: 'Viernes' },
    { idx: 6, nombre: 'Sábado' },
    { idx: 0, nombre: 'Domingo' }
];

const BLOQUES_2H = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];

function calcularRegresionLineal(puntos) {
    if (!puntos || puntos.length < 2) {
        return [];
    }
    const n = puntos.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    puntos.forEach((p) => {
        sumX += p.x;
        sumY += p.y;
        sumXY += p.x * p.y;
        sumXX += p.x * p.x;
    });
    const denom = (n * sumXX) - (sumX * sumX);
    if (Math.abs(denom) < 1e-9) {
        return [];
    }
    const m = ((n * sumXY) - (sumX * sumY)) / denom;
    const b = (sumY - (m * sumX)) / n;

    const minX = Math.min(...puntos.map((p) => p.x));
    const maxX = Math.max(...puntos.map((p) => p.x));

    return [
        { x: minX, y: Math.max(0, (m * minX) + b) },
        { x: maxX, y: Math.max(0, (m * maxX) + b) }
    ];
}

export function calcularAnalisisEsperaFIFO(recepcionFiltrada, opciones = {}) {
    const {
        turno = 'TODOS',
        flujo = 'TODOS',
        diaSemana = null,
        bloque2h = null,
        loteSeleccionado = null,
        metricaDispersion = 'separado'
    } = opciones;

    const baseSubfiltros = recepcionFiltrada.filter((r) => {
        if (turno && turno !== 'TODOS' && r.Turno !== turno) return false;
        if (flujo && flujo !== 'TODOS' && r.Flujo !== flujo) return false;
        return true;
    });

    const registrosDetallados = baseSubfiltros.filter((r) => {
        if (diaSemana !== null && diaSemana !== undefined && r.Dia_Semana !== diaSemana) return false;
        if (bloque2h !== null && bloque2h !== undefined && r.Hora_Bloque_2h !== bloque2h) return false;
        if (loteSeleccionado && r.Lote !== loteSeleccionado) return false;
        return true;
    });

    const fuenteKpis = registrosDetallados.length > 0 ? registrosDetallados : baseSubfiltros;

    let fifoNum = 0, fifoDen = 0;
    let frescoNum = 0, frescoDen = 0;
    let flacFlojaNum = 0, flacFlojaDen = 0;
    let despMelNum = 0, despMelDen = 0;

    fuenteKpis.forEach((r) => {
        const peso = r.Total_Recibido > 0 ? r.Total_Recibido : 1;
        if (r.Espera_Horas !== null && r.Espera_Horas !== undefined) {
            fifoNum += r.Espera_Horas * peso;
            fifoDen += peso;
        }
        const calPeso = r.Calidad?.lbs_muestra > 0 ? r.Calidad.lbs_muestra : 0;
        if (calPeso > 0) {
            frescoNum += (r.Calidad.fresco_sano_pond || 0) * calPeso;
            frescoDen += calPeso;

            const defFlacFloja = (r.Calidad.flacido_pond || 0) + (r.Calidad.cab_floja_pond || 0);
            flacFlojaNum += defFlacFloja * calPeso;
            flacFlojaDen += calPeso;

            const defDespMel = (r.Calidad.cab_desprendida_pond || 0) + (r.Calidad.melanosis_pond || 0);
            despMelNum += defDespMel * calPeso;
            despMelDen += calPeso;
        }
    });

    const esperaPonderadaHoras = fifoDen > 0 ? fifoNum / fifoDen : null;
    const frescoSanoPct = frescoDen > 0 ? frescoNum / frescoDen : 0;
    const flacidoCabFlojaPct = flacFlojaDen > 0 ? flacFlojaNum / flacFlojaDen : 0;
    const cabDespMelanosisPct = despMelDen > 0 ? despMelNum / despMelDen : 0;

    const celdasMap = new Map();
    baseSubfiltros.forEach((r) => {
        if (r.Dia_Semana === null || r.Hora_Bloque_2h === null || r.Espera_Horas === null) return;
        const key = `${r.Dia_Semana}_${r.Hora_Bloque_2h}`;
        if (!celdasMap.has(key)) {
            celdasMap.set(key, {
                diaSemana: r.Dia_Semana,
                bloque2h: r.Hora_Bloque_2h,
                lotesSet: new Set(),
                libras: 0,
                esperaPondNum: 0,
                esperaPondDen: 0,
                frescoNum: 0,
                frescoDen: 0,
                flacFlojaNum: 0,
                flacFlojaDen: 0
            });
        }
        const c = celdasMap.get(key);
        c.lotesSet.add(r.Lote);
        const lbs = r.Total_Recibido > 0 ? r.Total_Recibido : 1;
        c.libras += r.Total_Recibido || 0;
        c.esperaPondNum += r.Espera_Horas * lbs;
        c.esperaPondDen += lbs;

        const calPeso = r.Calidad?.lbs_muestra > 0 ? r.Calidad.lbs_muestra : 0;
        if (calPeso > 0) {
            c.frescoNum += (r.Calidad.fresco_sano_pond || 0) * calPeso;
            c.frescoDen += calPeso;
            const ff = (r.Calidad.flacido_pond || 0) + (r.Calidad.cab_floja_pond || 0);
            c.flacFlojaNum += ff * calPeso;
            c.flacFlojaDen += calPeso;
        }
    });

    let celdaMasCritica = null;
    const filasMapaCalor = DIAS_SEMANA.map((dia) => {
        const celdas = BLOQUES_2H.map((hInicio) => {
            const key = `${dia.idx}_${hInicio}`;
            const raw = celdasMap.get(key);
            const numLotes = raw ? raw.lotesSet.size : 0;
            const esperaProm = raw && raw.esperaPondDen > 0 ? raw.esperaPondNum / raw.esperaPondDen : null;
            const frescoProm = raw && raw.frescoDen > 0 ? raw.frescoNum / raw.frescoDen : 0;
            const flacFlojaProm = raw && raw.flacFlojaDen > 0 ? raw.flacFlojaNum / raw.flacFlojaDen : 0;
            const muestraBaja = numLotes > 0 && numLotes < UMBRALES.minLotesMuestraMapaCalor;
            const esCritica = esperaProm !== null && numLotes >= UMBRALES.minLotesMuestraMapaCalor && esperaProm > UMBRALES.esperaCriticaHoras;

            const celdaObj = {
                diaIdx: dia.idx,
                diaNombre: dia.nombre,
                bloque2h: hInicio,
                etiquetaBloque: `${String(hInicio).padStart(2, '0')}:00 a ${String(hInicio + 2).padStart(2, '0')}:00`,
                numLotes,
                libras: raw ? raw.libras : 0,
                esperaProm,
                frescoProm,
                flacFlojaProm,
                muestraBaja,
                esCritica
            };

            if (numLotes >= UMBRALES.minLotesMuestraMapaCalor && esperaProm !== null) {
                if (!celdaMasCritica || esperaProm > celdaMasCritica.esperaProm) {
                    celdaMasCritica = celdaObj;
                }
            }
            return celdaObj;
        });

        const totalDiaLotes = celdas.reduce((acc, c) => acc + c.numLotes, 0);
        return {
            diaIdx: dia.idx,
            diaNombre: dia.nombre,
            totalLotes: totalDiaLotes,
            celdas
        };
    }).filter((fila) => fila.totalLotes > 0);

    const titularResumen = celdaMasCritica
        ? `Franja más crítica: ${celdaMasCritica.diaNombre.toLowerCase()} ${celdaMasCritica.etiquetaBloque}, espera promedio ${celdaMasCritica.esperaProm.toFixed(1)} h en ${celdaMasCritica.numLotes} lotes.`
        : 'Sin franjas con muestra suficiente (>= 3 lotes) en el rango seleccionado.';

    // Dispersión: Espera FIFO (h) vs Fresco, Flácido y Cabeza Floja separados
    const puntosDispersion = baseSubfiltros
        .filter((r) => {
            if (diaSemana !== null && diaSemana !== undefined && r.Dia_Semana !== diaSemana) return false;
            if (bloque2h !== null && bloque2h !== undefined && r.Hora_Bloque_2h !== bloque2h) return false;
            return r.Espera_Horas !== null && r.Calidad && r.Calidad.lbs_muestra > 0;
        })
        .map((r) => {
            const fresco = Number((r.Calidad.fresco_sano_pond || 0).toFixed(2));
            const flacido = Number((r.Calidad.flacido_pond || 0).toFixed(2));
            const cabFloja = Number((r.Calidad.cab_floja_pond || 0).toFixed(2));
            const yVal = metricaDispersion === 'fresco' ? fresco : flacido;
            return {
                x: Number(r.Espera_Horas.toFixed(2)),
                y: yVal,
                fresco,
                flacido,
                cabFloja,
                lote: r.Lote,
                camaronera: r.Camaronera,
                libras: r.Total_Recibido
            };
        });

    const lineaTendencia = calcularRegresionLineal(puntosDispersion);

    return {
        bloques2h: BLOQUES_2H,
        kpis: {
            esperaPonderadaHoras,
            frescoSanoPct,
            flacidoCabFlojaPct,
            cabDespMelanosisPct
        },
        titularResumen,
        filasMapaCalor,
        dispersion: {
            metrica: metricaDispersion,
            puntos: puntosDispersion,
            lineaTendencia
        },
        tablaDetallada: registrosDetallados
    };
}
