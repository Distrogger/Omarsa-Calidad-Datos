/**
 * Cálculos puros para la Página 3: Tiempos de Espera FIFO,
 * KPI de Total Lotes Evaluados, filtro por lote, regresión lineal y tabla detallada por fracción.
 */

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
        loteSeleccionado = null,
        busquedaLote = '',
        metricaDispersion = 'defectos'
    } = opciones;

    const queryLote = (busquedaLote || '').trim().toLowerCase();

    const baseSubfiltros = recepcionFiltrada.filter((r) => {
        if (turno && turno !== 'TODOS' && r.Turno !== turno) return false;
        if (flujo && flujo !== 'TODOS' && r.Flujo !== flujo) return false;
        return true;
    });

    const registrosDetallados = baseSubfiltros.filter((r) => {
        if (loteSeleccionado && r.Lote !== loteSeleccionado) return false;
        if (queryLote && !String(r.Lote || '').toLowerCase().includes(queryLote)) return false;
        return true;
    });

    const fuenteKpis = registrosDetallados;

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

    const totalTandas = registrosDetallados.length;
    const totalLotesEvaluados = new Set(registrosDetallados.map((r) => r.Lote)).size;

    const titularResumen = totalTandas > 0
        ? `Monitoreo activo: ${totalLotesEvaluados.toLocaleString()} lotes únicos (${totalTandas.toLocaleString()} llegadas/tandas evaluadas).`
        : 'Sin registros de recepción FIFO para los filtros actuales.';

    const puntosDispersion = baseSubfiltros
        .filter((r) => {
            if (queryLote && !String(r.Lote || '').toLowerCase().includes(queryLote)) return false;
            return r.Espera_Horas !== null && r.Calidad && r.Calidad.lbs_muestra > 0;
        })
        .map((r) => {
            const fresco = Number((r.Calidad.fresco_sano_pond || 0).toFixed(2));
            const flacido = Number((r.Calidad.flacido_pond || 0).toFixed(2));
            const cabFloja = Number((r.Calidad.cab_floja_pond || 0).toFixed(2));
            const yVal = metricaDispersion === 'fresco' ? fresco : Number((flacido + cabFloja).toFixed(2));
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
        kpis: {
            totalLotesEvaluados,
            totalTandas,
            esperaPonderadaHoras,
            frescoSanoPct,
            flacidoCabFlojaPct,
            cabDespMelanosisPct
        },
        titularResumen,
        dispersion: {
            metrica: metricaDispersion,
            puntos: puntosDispersion,
            lineaTendencia
        },
        tablaDetallada: registrosDetallados
    };
}
