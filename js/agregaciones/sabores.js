/**
 * Cálculos puros para la Página 2: Sabores y Combustible.
 */

function aNumero(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (val === null || val === undefined) return 0;
    const limpio = String(val).replace(/,/g, '.').replace(/%/g, '').trim();
    const n = parseFloat(limpio);
    return Number.isFinite(n) ? n : 0;
}

function sumarSubcolumnasSabor(raw, prefijo, parte = 'entero') {
    if (!raw || typeof raw !== 'object') return 0;
    const intensidades = ['muy leve', 'leve', 'fuerte'];
    return intensidades.reduce((acc, int) => {
        const claveExacta = `Sabor ${prefijo} ${parte} ${int} %`;
        if (claveExacta in raw) return acc + aNumero(raw[claveExacta]);

        const objetivo = `sabor ${prefijo} ${parte} ${int} %`;
        for (const k of Object.keys(raw)) {
            if (k.replace(/\s+/g, ' ').trim().toLowerCase() === objetivo) {
                return acc + aNumero(raw[k]);
            }
        }
        return acc;
    }, 0);
}

function extraerMetricasSaborLote(l) {
    const sab = l.Sabores || {};
    const raw = l._rawSabor || sab._raw || sab;

    const tieneCombPond = typeof sab.combustible_pond === 'number';
    const tieneTierraPond = typeof sab.tierra_pond === 'number';
    const tieneChocloPond = typeof sab.choclo_pond === 'number';
    const tieneManglePond = typeof sab.mangle_pond === 'number';
    const tieneGallinazaPond = typeof sab.gallinaza_pond === 'number';

    const otrosEntero =
        sumarSubcolumnasSabor(raw, 'otros', 'entero') ||
        aNumero(raw['Sabor otros entero muy leve %']) +
        aNumero(raw['Sabor otros entero leve %']) +
        aNumero(raw['Sabor otros entero fuerte %']);

    const combEnteroCalculado =
        sumarSubcolumnasSabor(raw, 'combustible', 'entero') + otrosEntero;

    const combColaCalculado =
        sumarSubcolumnasSabor(raw, 'combustible', 'cola') +
        sumarSubcolumnasSabor(raw, 'otros', 'cola');

    const tierraCalculado = sumarSubcolumnasSabor(raw, 'tierra', 'entero');
    const chocloCalculado = sumarSubcolumnasSabor(raw, 'choclo', 'entero');
    const mangleCalculado = sumarSubcolumnasSabor(raw, 'mangle', 'entero');
    const gallinazaCalculado = sumarSubcolumnasSabor(raw, 'gallinaza', 'entero');

    const caracteristico =
        typeof sab.caracteristico_pond === 'number'
            ? sab.caracteristico_pond
            : aNumero(raw['Sabor caracteristico %']);

    const caracteristicoCola =
        typeof sab.caracteristico_cola_pond === 'number'
            ? sab.caracteristico_cola_pond
            : aNumero(raw['Sabor caracteristico cola %']);

    const combustible = tieneCombPond && sab.combustible_pond > 0
        ? sab.combustible_pond
        : (combEnteroCalculado > 0 ? combEnteroCalculado : (sab.combustible_pond || 0));

    const combustibleCola = sab.combustible_cola_pond > 0
        ? sab.combustible_cola_pond
        : combColaCalculado;

    const tierra = tieneTierraPond && sab.tierra_pond > 0
        ? sab.tierra_pond
        : (tierraCalculado > 0 ? tierraCalculado : (sab.tierra_pond || 0));

    const choclo = tieneChocloPond && sab.choclo_pond > 0
        ? sab.choclo_pond
        : (chocloCalculado > 0 ? chocloCalculado : (sab.choclo_pond || 0));

    const mangle = tieneManglePond && sab.mangle_pond > 0
        ? sab.mangle_pond
        : (mangleCalculado > 0 ? mangleCalculado : (sab.mangle_pond || 0));

    const gallinaza = tieneGallinazaPond && sab.gallinaza_pond > 0
        ? sab.gallinaza_pond
        : (gallinazaCalculado > 0 ? gallinazaCalculado : (sab.gallinaza_pond || 0));

    const lbsMuestra =
        aNumero(sab.lbs_muestra) > 0
            ? aNumero(sab.lbs_muestra)
            : (aNumero(raw['Libras recibidas total']) > 0
                ? aNumero(raw['Libras recibidas total'])
                : (aNumero(raw['Libras recibidas']) > 0
                    ? aNumero(raw['Libras recibidas'])
                    : aNumero(l.Libras_Recibidas)));

    return {
        lbsMuestra,
        caracteristico,
        caracteristicoCola,
        combustible,
        combustibleCola,
        tierra,
        choclo,
        mangle,
        gallinaza
    };
}

function clasificarEstadoSabor(item) {
    if (item.combustiblePct >= 1.0) {
        return { estado: 'Crítico Combustible', nivel: 'critico' };
    }
    if (item.combustiblePct > 0 || item.combustibleColaPct > 0) {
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

    let pondCarNum = 0, pondCarDen = 0;
    let pondCombNum = 0, pondCombDen = 0;
    let pondTierraNum = 0, pondTierraDen = 0;
    let pondChocloNum = 0, pondChocloDen = 0;
    let pondMangleNum = 0, pondMangleDen = 0;
    let pondGallinazaNum = 0, pondGallinazaDen = 0;
    let librasTotales = 0;

    const porCamaronera = new Map();
    const porFecha = new Map();

    (lotesFiltrados || []).forEach((l) => {
        const m = extraerMetricasSaborLote(l);
        const lbsBase = m.lbsMuestra;
        if (lbsBase <= 0) return;

        const car = m.caracteristico;
        const carCola = m.caracteristicoCola;
        const comb = m.combustible;
        const combCola = m.combustibleCola;
        const tierra = m.tierra;
        const choclo = m.choclo;
        const mangle = m.mangle;
        const gallinaza = m.gallinaza;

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

        if (!camaroneraSeleccionada || l.Camaronera === camaroneraSeleccionada) {
            librasTotales += lbsBase;
            pondCarNum += car * lbsBase;
            pondCarDen += lbsBase;
            pondCombNum += comb * lbsBase;
            pondCombDen += lbsBase;
            pondTierraNum += tierra * lbsBase;
            pondTierraDen += lbsBase;
            pondChocloNum += choclo * lbsBase;
            pondChocloDen += lbsBase;
            pondMangleNum += mangle * lbsBase;
            pondMangleDen += lbsBase;
            pondGallinazaNum += gallinaza * lbsBase;
            pondGallinazaDen += lbsBase;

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

    const caracteristicoPct = pondCarDen > 0 ? pondCarNum / pondCarDen : 0;
    const combustiblePct = pondCombDen > 0 ? pondCombNum / pondCombDen : 0;
    const tierraPct = pondTierraDen > 0 ? pondTierraNum / pondTierraDen : 0;
    const chocloPct = pondChocloDen > 0 ? pondChocloNum / pondChocloDen : 0;
    const manglePct = pondMangleDen > 0 ? pondMangleNum / pondMangleDen : 0;
    const gallinazaPct = pondGallinazaDen > 0 ? pondGallinazaNum / pondGallinazaDen : 0;
    const atipicosTotalPct = chocloPct + manglePct + gallinazaPct;

    const ranking = Array.from(porCamaronera.values())
        .map((c) => {
            const row = {
                camaronera: c.camaronera,
                libras: c.lbs,
                caracteristicoPct: c.lbs > 0 ? c.carSum / c.lbs : 0,
                caracteristicoColaPct: c.lbs > 0 ? c.carColaSum / c.lbs : 0,
                combustiblePct: c.lbs > 0 ? c.combSum / c.lbs : 0,
                combustibleColaPct: c.lbs > 0 ? c.combColaSum / c.lbs : 0,
                tierraPct: c.lbs > 0 ? c.tierraSum / c.lbs : 0,
                chocloPct: c.lbs > 0 ? c.chocloSum / c.lbs : 0,
                manglePct: c.lbs > 0 ? c.mangleSum / c.lbs : 0,
                gallinazaPct: c.lbs > 0 ? c.gallinazaSum / c.lbs : 0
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
                    label: 'Combustible Entero (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.combSum / f.lbs : 0))
                }
            ]
            : [
                {
                    label: 'Tierra Total (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.tierraSum / f.lbs : 0))
                },
                {
                    label: 'Choclo (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.chocloSum / f.lbs : 0))
                },
                {
                    label: 'Mangle (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.mangleSum / f.lbs : 0))
                },
                {
                    label: 'Gallinaza (%)',
                    data: fechasOrdenadas.map((f) => (f.lbs > 0 ? f.gallinazaSum / f.lbs : 0))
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
