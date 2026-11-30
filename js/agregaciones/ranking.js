/**
 * Cálculos puros para el Ranking de Camaroneras y Proveedores con semáforo por clase.
 */

import { UMBRALES } from '../config.js';

export function evaluarSemaforoPorClase(pctClaseA) {
    if (pctClaseA >= UMBRALES.claseAVerdeMinimo) {
        return { estado: 'Óptimo', color: 'emerald' };
    }
    if (pctClaseA >= UMBRALES.claseAAmarilloMinimo) {
        return { estado: 'Atención', color: 'amber' };
    }
    return { estado: 'Crítico', color: 'red' };
}

export function calcularRankingCamaroneras(lotesFiltrados, camaroneraFiltro = null) {
    const mapa = new Map();

    lotesFiltrados.forEach((l) => {
        if (!l.Camaronera || l.Camaronera === 'Desconocida') return;
        if (camaroneraFiltro && l.Camaronera !== camaroneraFiltro) return;

        if (!mapa.has(l.Camaronera)) {
            mapa.set(l.Camaronera, {
                camaronera: l.Camaronera,
                librasProcesadas: 0,
                rechazo: 0,
                clases: { A: 0, B: 0, C: 0, D: 0 },
                frescoPondNum: 0,
                frescoPondDen: 0
            });
        }

        const item = mapa.get(l.Camaronera);
        item.librasProcesadas += l.Libras_Procesadas || 0;
        item.rechazo += l.Rechazo || 0;
        item.clases.A += l.Clases?.A || 0;
        item.clases.B += l.Clases?.B || 0;
        item.clases.C += l.Clases?.C || 0;
        item.clases.D += l.Clases?.D || 0;

        const peso = l.Calidad?.lbs_muestra > 0 ? l.Calidad.lbs_muestra : (l.Libras_Procesadas || 0);
        if (peso > 0 && l.Calidad?.fresco_sano_pond > 0) {
            item.frescoPondNum += l.Calidad.fresco_sano_pond * peso;
            item.frescoPondDen += peso;
        }
    });

    return Array.from(mapa.values())
        .filter((item) => item.librasProcesadas > 0)
        .map((item) => {
            const base = item.librasProcesadas;
            const pctA = (item.clases.A / base) * 100;
            const pctTalla = (item.clases.B / base) * 100;
            const pctC = (item.clases.C / base) * 100;
            const pctD = (item.clases.D / base) * 100;
            const pctRechazo = (item.rechazo / base) * 100;
            const frescoSanoPct = item.frescoPondDen > 0 ? item.frescoPondNum / item.frescoPondDen : 0;
            const semaforo = evaluarSemaforoPorClase(pctA);

            return {
                camaronera: item.camaronera,
                librasProcesadas: base,
                frescoSanoPct,
                pctA,
                pctTalla,
                pctC,
                pctD,
                pctRechazo,
                semaforo
            };
        })
        .sort((a, b) => {
            if (Math.abs(b.pctA - a.pctA) > 0.01) {
                return b.pctA - a.pctA;
            }
            return b.librasProcesadas - a.librasProcesadas;
        });
}
