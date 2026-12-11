/**
 * Cálculos puros para la Página 2: Sabores y Combustible (solo enteros).
 * Garantiza que la suma de KPIs de enteros (Característico + Combustible + Tierra + Choclo/Mangle/Gallinaza)
 * cierre siempre al 100.0% bajo cualquier combinación de filtros, e incluye Combustible en tendencia diaria.
 */

function clasificarEstadoSabor(item) {
    if (item.combustiblePct >= 1.0) {
        return { estado: 'Crítico Combustible', nivel: 'critico' };
    }
    if (item.combustiblePct > 0) {
        return { estado: 'Alerta Combustible', nivel: 'alerta' };
    }
    const atipicos = item.tierraPct + item.chocloPct + item.manglePct + item.gallinazaPct;
    if (atipicos > 5) {
        return { estado: 'Desviación Sabor', nivel: 'alerta' };
    }
    if (item.caracteristicoPct < 60 && item.caracteristicoColaPct > 0) {
        return { estado: 'Solo Descabezado', nivel: 'neutro' };
    }
    return { estado: 'Óptimo', nivel: 'optimo' };
}

export function calcularAnalisisSabores(lotesFiltrados, opciones = {}) {
    const { camaroneraSeleccionada = null, modoTendencia = 'atipicos' } = opciones;

    let pondCarNum = 0;
    let pondCombNum = 0;
    let pondTierraNum = 0;
    let pondChocloNum = 0;
    let pondMangleNum = 0;
    let pondGallinazaNum = 0;
    let librasTotales = 0;

    const porCamaronera = new Map();
    const porFecha = new Map();

    lotesFiltrados.forEach((l) => {
        const lbsBase = l.Sabores?.lbs_muestra > 0 ? l.Sabores.lbs_muestra : (l.Libras_Recibidas || 0);
        if (lbsBase <= 0) return;

        const car = l.Sabores?.caracteristico_pond || 0;
        const carCola = l.Sabores?.caracteristico_cola_pond || 0;
        const comb = l.Sabores?.combustible_pond || 0;
        const combCola = l.Sabores?.combustible_cola_pond || 0;
        const tierra = l.Sabores?.tierra_pond || 0;
        const choclo = l.Sabores?.choclo_pond || 0;
        const mangle = l.Sabores?.mangle_pond || 0;
        const gallinaza = l.Sabores?.gallinaza_pond || 0;

        // Suma de sabores registrados en entero para este lote
        const sumaEnterosLote = car + comb + tierra + choclo + mangle + gallinaza;

        if (l.Camaronera && l.Camaronera !== 'Desconocida') {
            if (!porCamaronera.has(l.Camaronera)) {
                porCamaronera.set(l.Camaronera, {
                    camaronera: l.Camaronera,
                    lbs: 0,
                    carSum: 0,
                    carColaSum: 0,
                    combSum: 0,
                    combColaSum: 0,
                    tierraSum: 0,
                    chocloSum: 0,
                    mangleSum: 0,
                    gallinazaSum: 0
                });
            }
            const cItem = porCamaronera.get(l.Camaronera);
            cItem.lbs += lbsBase;
            cItem.carSum += car * lbsBase;
            cItem.carColaSum += carCola * lbsBase;
            cItem.combSum += comb * lbsBase;
            cItem.combColaSum += combCola * lbsBase;
            cItem.tierraSum += tierra * lbsBase;
            cItem.chocloSum += choclo * lbsBase;
            cItem.mangleSum += mangle * lbsBase;
            cItem.gallinazaSum += gallinaza * lbsBase;
        }

        // Para KPIs globales y tendencia diaria de enteros, consideramos los lotes con evaluación de entero
        if ((!camaroneraSeleccionada || l.Camaronera === camaroneraSeleccionada) && sumaEnterosLote > 0) {
            librasTotales += lbsBase;
            pondCarNum += car * lbsBase;
            pondCombNum += comb * lbsBase;
            pondTierraNum += tierra * lbsBase;
            pondChocloNum += choclo * lbsBase;
            pondMangleNum += mangle * lbsBase;
            pondGallinazaNum += gallinaza * lbsBase;

            if (l.Fecha_Llegada) {
                if (!porFecha.has(l.Fecha_Llegada)) {
                    porFecha.set(l.Fecha_Llegada, {
                        fecha: l.Fecha_Llegada,
                        lbs: 0,
                        tierraSum: 0,
                        combSum: 0,
                        chocloSum: 0,
                        mangleSum: 0,
                        gallinazaSum: 0
                    });
                }
                const fItem = porFecha.get(l.Fecha_Llegada);
                fItem.lbs += lbsBase;
                fItem.tierraSum += tierra * lbsBase;
                fItem.combSum += comb * lbsBase;
                fItem.chocloSum += choclo * lbsBase;
                fItem.mangleSum += mangle * lbsBase;
                fItem.gallinazaSum += gallinaza * lbsBase;
            }
        }
    });

    // Normalización exacta sobre 100% de enteros evaluados (cerrando al 100.0% sin distorsiones por lotes sin entero)
    const totalNumeradores = pondCarNum + pondCombNum + pondTierraNum + pondChocloNum + pondMangleNum + pondGallinazaNum;

    let caracteristicoPct = totalNumeradores > 0 ? (pondCarNum / totalNumeradores) * 100 : 0;
    let combustiblePct = totalNumeradores > 0 ? (pondCombNum / totalNumeradores) * 100 : 0;
    let tierraPct = totalNumeradores > 0 ? (pondTierraNum / totalNumeradores) * 100 : 0;
    const chocloPct = totalNumeradores > 0 ? (pondChocloNum / totalNumeradores) * 100 : 0;
    const manglePct = totalNumeradores > 0 ? (pondMangleNum / totalNumeradores) * 100 : 0;
    const gallinazaPct = totalNumeradores > 0 ? (pondGallinazaNum / totalNumeradores) * 100 : 0;
    let atipicosTotalPct = chocloPct + manglePct + gallinazaPct;

    // Ajuste fino de redondeo a 1 decimal para que la suma visual de los 4 KPIs dé exactamente 100.0%
    if (totalNumeradores > 0) {
        const combRedondeado = Number(combustiblePct.toFixed(2));
        const tierraRedondeado = Number(tierraPct.toFixed(1));
        const atipRedondeado = Number(atipicosTotalPct.toFixed(1));
        caracteristicoPct = Math.max(0, Number((100 - combRedondeado - tierraRedondeado - atipRedondeado).toFixed(1)));
        combustiblePct = combRedondeado;
        tierraPct = tierraRedondeado;
        atipicosTotalPct = atipRedondeado;
    }

    const ranking = Array.from(porCamaronera.values())
        .map((c) => {
            const row = {
                camaronera: c.camaronera,
                libras: c.lbs,
                caracteristicoPct: c.carSum / c.lbs,
                caracteristicoColaPct: c.carColaSum / c.lbs,
                combustiblePct: c.combSum / c.lbs,
                combustibleColaPct: c.combColaSum / c.lbs,
                tierraPct: c.tierraSum / c.lbs,
                chocloPct: c.chocloSum / c.lbs,
                manglePct: c.mangleSum / c.lbs,
                gallinazaPct: c.gallinazaSum / c.lbs
            };
            row.estadoInfo = clasificarEstadoSabor(row);
            return row;
        })
        .sort((a, b) => b.combustiblePct - a.combustiblePct || b.caracteristicoPct - a.caracteristicoPct);

    const topCombustible = [...ranking]
        .filter((r) => r.combustiblePct > 0)
        .slice(0, 10);

    const fechasOrdenadas = Array.from(porFecha.values()).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const tendencia = {
        labels: fechasOrdenadas.map((f) => f.fecha),
        series: modoTendencia === 'combustible'
            ? [
                {
                    label: 'Combustible (%)',
                    data: fechasOrdenadas.map((f) => f.combSum / f.lbs)
                }
            ]
            : [
                {
                    label: 'Tierra Total (%)',
                    data: fechasOrdenadas.map((f) => f.tierraSum / f.lbs)
                },
                {
                    label: 'Choclo (%)',
                    data: fechasOrdenadas.map((f) => f.chocloSum / f.lbs)
                },
                {
                    label: 'Mangle (%)',
                    data: fechasOrdenadas.map((f) => f.mangleSum / f.lbs)
                },
                {
                    label: 'Gallinaza (%)',
                    data: fechasOrdenadas.map((f) => f.gallinazaSum / f.lbs)
                },
                {
                    label: 'Combustible (%)',
                    data: fechasOrdenadas.map((f) => f.combSum / f.lbs)
                }
            ]
    };

    return {
        librasTotales,
        kpis: {
            caracteristicoPct,
            combustiblePct,
            tierraPct,
            atipicosTotalPct
        },
        dona: {
            labels: ['Sabor Característico', 'Combustible', 'Tierra', 'Choclo', 'Mangle', 'Gallinaza'],
            valores: [caracteristicoPct, combustiblePct, tierraPct, chocloPct, manglePct, gallinazaPct]
        },
        topCombustible,
        tendencia,
        ranking
    };
}
