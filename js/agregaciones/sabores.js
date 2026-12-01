/**
 * Cálculos puros para la Página 2: Sabores y Combustible (lógica del código original).
 */

function aNumero(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (val === null || val === undefined) return 0;
    const limpio = String(val).replace(/,/g, '.').replace(/%/g, '').replace(/"/g, '').trim();
    const n = parseFloat(limpio);
    return Number.isFinite(n) ? n : 0;
}

function obtenerValorColumna(raw, posiblesNombres) {
    if (!raw || typeof raw !== 'object') return 0;
    const lista = Array.isArray(posiblesNombres) ? posiblesNombres : [posiblesNombres];
    const claves = Object.keys(raw);
    for (const nombre of lista) {
        const objetivo = String(nombre).replace(/\s+/g, ' ').trim().toLowerCase();
        for (const k of claves) {
            if (k.replace(/\s+/g, ' ').trim().toLowerCase() === objetivo) {
                return aNumero(raw[k]);
            }
        }
    }
    return 0;
}

function sumarIntensidades(raw, saborBase, parte = 'entero') {
    const intensidades = ['muy leve', 'leve', 'fuerte'];
    return intensidades.reduce((acc, int) => {
        return acc + obtenerValorColumna(raw, [`Sabor ${saborBase} ${parte} ${int} %`]);
    }, 0);
}

function extraerSaborLote(l) {
    const sab = l.Sabores || {};
    const raw = l._rawSabor || sab._raw || sab;

    const tieneRawSabor = raw && (
        'Sabor caracteristico %' in raw ||
        'Sabor combustible entero leve %' in raw ||
        'Sabor combustible entero muy leve %' in raw ||
        'Sabor combustible entero fuerte %' in raw ||
        'Sabor tierra entero leve %' in raw ||
        Object.keys(raw).some((k) => k.toLowerCase().startsWith('sabor '))
    );

    let caracteristico = 0;
    let caracteristicoCola = 0;
    let tml = 0, tl = 0, tf = 0;
    let cml = 0, cl = 0, cf = 0;
    let combCola = 0;
    let chocloTotal = 0;
    let gallinazaTotal = 0;
    let mangleTotal = 0;

    if (tieneRawSabor) {
        caracteristico = obtenerValorColumna(raw, ['Sabor caracteristico %']);
        caracteristicoCola = obtenerValorColumna(raw, ['Sabor caracteristico cola %']);

        tml = obtenerValorColumna(raw, ['Sabor tierra entero muy leve %']);
        tl = obtenerValorColumna(raw, ['Sabor tierra entero leve %']);
        tf = obtenerValorColumna(raw, ['Sabor tierra entero fuerte %']);

        const otML = obtenerValorColumna(raw, ['Sabor otros entero muy leve %']);
        const otL = obtenerValorColumna(raw, ['Sabor otros entero leve %']);
        const otF = obtenerValorColumna(raw, ['Sabor otros entero fuerte %']);

        cml = obtenerValorColumna(raw, ['Sabor combustible entero muy leve %']) + otML;
        cl = obtenerValorColumna(raw, ['Sabor combustible entero leve %']) + otL;
        cf = obtenerValorColumna(raw, ['Sabor combustible entero fuerte %']) + otF;

        combCola =
            sumarIntensidades(raw, 'combustible', 'cola') +
            sumarIntensidades(raw, 'otros', 'cola');

        chocloTotal = sumarIntensidades(raw, 'choclo', 'entero');
        gallinazaTotal = sumarIntensidades(raw, 'gallinaza', 'entero');
        mangleTotal = sumarIntensidades(raw, 'mangle', 'entero');
    } else {
        caracteristico = aNumero(sab.caracteristico_pond ?? l.Sabor_Caract);
        caracteristicoCola = aNumero(sab.caracteristico_cola_pond ?? l.Sabor_Caract_Cola);
        tml = aNumero(sab.tml ?? l.TML);
        tl = aNumero(sab.tl ?? l.TL);
        tf = aNumero(sab.tf ?? l.TF);
        cml = aNumero(sab.cml ?? l.CML);
        cl = aNumero(sab.cl ?? l.CL);
        cf = aNumero(sab.cf ?? l.CF);
        combCola = aNumero(sab.combustible_cola_pond ?? l.Comb_Cola);
        chocloTotal = aNumero(sab.choclo_pond ?? l.Choclo_Total);
        gallinazaTotal = aNumero(sab.gallinaza_pond ?? l.Gallinaza_Total);
        mangleTotal = aNumero(sab.mangle_pond ?? l.Mangle_Total);
        if (!cml && !cl && !cf && aNumero(sab.combustible_pond ?? l.Comb_Entero_Total) > 0) {
            cl = aNumero(sab.combustible_pond ?? l.Comb_Entero_Total);
        }
    }

    const combEnteroTotal = cml + cl + cf;
    const tierraEnteroTotal = tml + tl + tf;
    const otrosSabores = chocloTotal + gallinazaTotal + mangleTotal;
    const totalSabEntero = caracteristico + combEnteroTotal + tierraEnteroTotal + otrosSabores;

    const lbsRecSab = obtenerValorColumna(raw, ['Libras recibidas total']);
    const lbsLote =
        lbsRecSab > 0
            ? lbsRecSab
            : (aNumero(sab.lbs_muestra) > 0
                ? aNumero(sab.lbs_muestra)
                : (aNumero(l.Libras_Recibidas_Sabores) > 0
                    ? aNumero(l.Libras_Recibidas_Sabores)
                    : aNumero(l.Libras_Recibidas)));

    const camaronera = (
        l.Camaronera_Oficial ||
        l.Camaronera ||
        obtenerValorColumnaTexto(raw, ['Camaronera']) ||
        'Desconocida'
    ).trim();

    const fechaIso = (
        l.Fecha_Llegada ||
        l.Fecha_ISO ||
        obtenerValorColumnaTexto(raw, ['Fecha llegada a planta', 'Fecha llegada']) ||
        ''
    ).trim();

    return {
        camaronera,
        fechaIso,
        lbsLote,
        totalSabEntero,
        caracteristico,
        caracteristicoCola,
        combEnteroTotal,
        combCola,
        cml,
        cl,
        cf,
        tierraEnteroTotal,
        chocloTotal,
        mangleTotal,
        gallinazaTotal
    };
}

function obtenerValorColumnaTexto(raw, posiblesNombres) {
    if (!raw || typeof raw !== 'object') return '';
    const lista = Array.isArray(posiblesNombres) ? posiblesNombres : [posiblesNombres];
    const claves = Object.keys(raw);
    for (const nombre of lista) {
        const objetivo = String(nombre).replace(/\s+/g, ' ').trim().toLowerCase();
        for (const k of claves) {
            if (k.replace(/\s+/g, ' ').trim().toLowerCase() === objetivo) {
                const v = raw[k];
                return v !== null && v !== undefined ? String(v).trim() : '';
            }
        }
    }
    return '';
}

function clasificarEstadoSabor(item) {
    if (item.pctCF > 0 || item.combustiblePct >= 5) {
        return { estado: 'Crítico Combustible', nivel: 'critico' };
    }
    if (item.combustiblePct > 0 || item.combustibleColaPct > 0) {
        return { estado: 'Alerta Combustible', nivel: 'alerta' };
    }
    if (!item.hasEntero) {
        return { estado: 'Solo Descabezado', nivel: 'neutro' };
    }
    if (item.tierraPct > 15 || item.caracteristicoPct < 80) {
        return { estado: 'Desviación Sabor', nivel: 'alerta' };
    }
    return { estado: 'Óptimo', nivel: 'optimo' };
}

export function calcularAnalisisSabores(lotesFiltrados, opciones = {}) {
    const { camaroneraSeleccionada = null, modoTendencia = 'atipicos' } = opciones;
    const lista = Array.isArray(lotesFiltrados) ? lotesFiltrados : [];

    let lbsRecibidasGlobal = 0;
    let lbsEvalEnteroGlobal = 0;
    let lbsCaract = 0;
    let lbsComb = 0;
    let lbsTierra = 0;
    let lbsChoclo = 0;
    let lbsMangle = 0;
    let lbsGallinaza = 0;
    let lotesConCombustible = 0;

    const porCamaronera = new Map();
    const porFecha = new Map();

    lista.forEach((l) => {
        const d = extraerSaborLote(l);
        if (d.lbsLote <= 0 && d.totalSabEntero <= 0) return;

        const entraGlobal = !camaroneraSeleccionada || d.camaronera === camaroneraSeleccionada;

        if (entraGlobal) {
            lbsRecibidasGlobal += d.lbsLote;
            if (d.totalSabEntero > 0) {
                lbsEvalEnteroGlobal += d.lbsLote;
                lbsCaract += (d.caracteristico / 100) * d.lbsLote;
                lbsComb += (d.combEnteroTotal / 100) * d.lbsLote;
                lbsTierra += (d.tierraEnteroTotal / 100) * d.lbsLote;
                lbsChoclo += (d.chocloTotal / 100) * d.lbsLote;
                lbsMangle += (d.mangleTotal / 100) * d.lbsLote;
                lbsGallinaza += (d.gallinazaTotal / 100) * d.lbsLote;
            }
            if (d.combEnteroTotal > 0 || d.combCola > 0) {
                lotesConCombustible++;
            }

            if (d.fechaIso) {
                if (!porFecha.has(d.fechaIso)) {
                    porFecha.set(d.fechaIso, {
                        fecha: d.fechaIso,
                        lbsTotal: 0,
                        lbsEntero: 0,
                        combSum: 0,
                        cmlSum: 0,
                        clSum: 0,
                        cfSum: 0,
                        combColaSum: 0,
                        tierraSum: 0,
                        chocloSum: 0,
                        mangleSum: 0,
                        gallinazaSum: 0,
                        lotesComb: 0,
                        lotesTotal: 0
                    });
                }
                const f = porFecha.get(d.fechaIso);
                f.lotesTotal++;
                f.lbsTotal += d.lbsLote;
                f.combColaSum += (d.combCola / 100) * d.lbsLote;
                if (d.combEnteroTotal > 0 || d.combCola > 0) f.lotesComb++;
                if (d.totalSabEntero > 0) {
                    f.lbsEntero += d.lbsLote;
                    f.combSum += (d.combEnteroTotal / 100) * d.lbsLote;
                    f.cmlSum += (d.cml / 100) * d.lbsLote;
                    f.clSum += (d.cl / 100) * d.lbsLote;
                    f.cfSum += (d.cf / 100) * d.lbsLote;
                    f.tierraSum += (d.tierraEnteroTotal / 100) * d.lbsLote;
                    f.chocloSum += (d.chocloTotal / 100) * d.lbsLote;
                    f.mangleSum += (d.mangleTotal / 100) * d.lbsLote;
                    f.gallinazaSum += (d.gallinazaTotal / 100) * d.lbsLote;
                }
            }
        }

        if (d.camaronera && d.camaronera !== 'Desconocida') {
            if (!porCamaronera.has(d.camaronera)) {
                porCamaronera.set(d.camaronera, {
                    camaronera: d.camaronera,
                    lotes: 0,
                    lotesComb: 0,
                    lbsTotal: 0,
                    lbsEntero: 0,
                    lbsCaract: 0,
                    lbsCaractCola: 0,
                    lbsCombEnt: 0,
                    lbsCombCola: 0,
                    lbsCML: 0,
                    lbsCL: 0,
                    lbsCF: 0,
                    lbsTierra: 0,
                    lbsChoclo: 0,
                    lbsMangle: 0,
                    lbsGallinaza: 0
                });
            }
            const p = porCamaronera.get(d.camaronera);
            p.lotes++;
            p.lbsTotal += d.lbsLote;
            if (d.combEnteroTotal > 0 || d.combCola > 0) p.lotesComb++;
            p.lbsCombCola += (d.combCola / 100) * d.lbsLote;
            p.lbsCaractCola += (d.caracteristicoCola / 100) * d.lbsLote;

            if (d.totalSabEntero > 0) {
                p.lbsEntero += d.lbsLote;
                p.lbsCaract += (d.caracteristico / 100) * d.lbsLote;
                p.lbsCombEnt += (d.combEnteroTotal / 100) * d.lbsLote;
                p.lbsCML += (d.cml / 100) * d.lbsLote;
                p.lbsCL += (d.cl / 100) * d.lbsLote;
                p.lbsCF += (d.cf / 100) * d.lbsLote;
                p.lbsTierra += (d.tierraEnteroTotal / 100) * d.lbsLote;
                p.lbsChoclo += (d.chocloTotal / 100) * d.lbsLote;
                p.lbsMangle += (d.mangleTotal / 100) * d.lbsLote;
                p.lbsGallinaza += (d.gallinazaTotal / 100) * d.lbsLote;
            }
        }
    });

    const baseLbs = lbsEvalEnteroGlobal > 0 ? lbsEvalEnteroGlobal : (lbsRecibidasGlobal || 1);
    const caracteristicoPct = (lbsCaract / baseLbs) * 100;
    const combustiblePct = (lbsComb / baseLbs) * 100;
    const tierraPct = (lbsTierra / baseLbs) * 100;
    const chocloPct = (lbsChoclo / baseLbs) * 100;
    const manglePct = (lbsMangle / baseLbs) * 100;
    const gallinazaPct = (lbsGallinaza / baseLbs) * 100;
    const atipicosTotalPct = chocloPct + manglePct + gallinazaPct;

    const ranking = Array.from(porCamaronera.values())
        .filter((p) => p.lbsTotal > 0 || p.lbsEntero > 0)
        .map((p) => {
            const pEnt = p.lbsEntero > 0 ? p.lbsEntero : (p.lbsTotal || 1);
            const pTot = p.lbsTotal > 0 ? p.lbsTotal : 1;
            const hasEntero = p.lbsEntero > 0;
            const lbsCombUnificado = p.lbsCombEnt + p.lbsCombCola;

            const row = {
                camaronera: p.camaronera,
                lotes: p.lotes,
                lotesComb: p.lotesComb,
                libras: p.lbsTotal,
                hasEntero,
                caracteristicoPct: hasEntero ? (p.lbsCaract / pEnt) * 100 : 0,
                caracteristicoColaPct: (p.lbsCaractCola / pTot) * 100,
                combustiblePct: hasEntero ? (p.lbsCombEnt / pEnt) * 100 : 0,
                combustibleColaPct: (p.lbsCombCola / pTot) * 100,
                combustibleUnificadoPct: (lbsCombUnificado / pTot) * 100,
                pctCML: hasEntero ? (p.lbsCML / pEnt) * 100 : 0,
                pctCL: hasEntero ? (p.lbsCL / pEnt) * 100 : 0,
                pctCF: hasEntero ? (p.lbsCF / pEnt) * 100 : 0,
                tierraPct: hasEntero ? (p.lbsTierra / pEnt) * 100 : 0,
                chocloPct: hasEntero ? (p.lbsChoclo / pEnt) * 100 : 0,
                manglePct: hasEntero ? (p.lbsMangle / pEnt) * 100 : 0,
                gallinazaPct: hasEntero ? (p.lbsGallinaza / pEnt) * 100 : 0
            };
            row.estadoInfo = clasificarEstadoSabor(row);
            return row;
        })
        .sort((a, b) => {
            if (Math.abs(a.combustibleUnificadoPct - b.combustibleUnificadoPct) > 0.01) {
                return b.combustibleUnificadoPct - a.combustibleUnificadoPct;
            }
            if (a.hasEntero !== b.hasEntero) return b.hasEntero - a.hasEntero;
            return b.caracteristicoPct - a.caracteristicoPct;
        });

    const topCombustible = [...ranking]
        .filter((r) => r.combustibleUnificadoPct > 0)
        .slice(0, 8);

    const fechasOrdenadas = Array.from(porFecha.values()).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const tendencia = {
        labels: fechasOrdenadas.map((f) => f.fecha),
        series: modoTendencia === 'combustible'
            ? [
                {
                    label: 'Comb. Fuerte (CF %)',
                    data: fechasOrdenadas.map((f) => (f.lbsEntero > 0 ? (f.cfSum / f.lbsEntero) * 100 : 0))
                },
                {
                    label: 'Comb. Leve (CL %)',
                    data: fechasOrdenadas.map((f) => (f.lbsEntero > 0 ? (f.clSum / f.lbsEntero) * 100 : 0))
                },
                {
                    label: 'Comb. Muy Leve (CML %)',
                    data: fechasOrdenadas.map((f) => (f.lbsEntero > 0 ? (f.cmlSum / f.lbsEntero) * 100 : 0))
                },
                {
                    label: 'Comb. en Cola (%)',
                    data: fechasOrdenadas.map((f) => (f.lbsTotal > 0 ? (f.combColaSum / f.lbsTotal) * 100 : 0))
                }
            ]
            : [
                {
                    label: 'Sabor Combustible (%)',
                    data: fechasOrdenadas.map((f) => (f.lbsEntero > 0 ? (f.combSum / f.lbsEntero) * 100 : 0))
                },
                {
                    label: 'Sabor a Tierra (%)',
                    data: fechasOrdenadas.map((f) => (f.lbsEntero > 0 ? (f.tierraSum / f.lbsEntero) * 100 : 0))
                },
                {
                    label: 'Sabor a Choclo (%)',
                    data: fechasOrdenadas.map((f) => (f.lbsEntero > 0 ? (f.chocloSum / f.lbsEntero) * 100 : 0))
                },
                {
                    label: 'Sabor a Mangle (%)',
                    data: fechasOrdenadas.map((f) => (f.lbsEntero > 0 ? (f.mangleSum / f.lbsEntero) * 100 : 0))
                },
                {
                    label: 'Gallinaza (%)',
                    data: fechasOrdenadas.map((f) => (f.lbsEntero > 0 ? (f.gallinazaSum / f.lbsEntero) * 100 : 0))
                }
            ]
    };

    return {
        librasTotales: lbsRecibidasGlobal,
        librasEvaluadasEntero: lbsEvalEnteroGlobal,
        lotesConCombustible,
        kpis: {
            caracteristicoPct,
            combustiblePct,
            tierraPct,
            atipicosTotalPct
        },
        dona: {
            labels: ['Característico', 'Tierra', 'Combustible', 'Choclo', 'Mangle', 'Gallinaza'],
            valores: [caracteristicoPct, tierraPct, combustiblePct, chocloPct, manglePct, gallinazaPct]
        },
        topCombustible,
        tendencia,
        ranking
    };
}
