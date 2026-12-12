/**
 * Construcción y filtrado de filas de la Matriz Organoléptica por Lote.
 * En Página 2 solo considera sabor en camarón entero para Tierra, Choclo y Combustible.
 */

export function construirFilasMatriz(lotesFiltrados, opciones = {}) {
    const {
        soloConSabor = false,
        busqueda = '',
        filtroTierra = '',
        filtroChoclo = '',
        filtroCombustible = '',
        filtroClase = ''
    } = opciones;

    const q = busqueda.trim().toLowerCase();

    return lotesFiltrados
        .filter((l) => {
            if (soloConSabor && (l.Sabores?.lbs_muestra || 0) <= 0) {
                return false;
            }
            if (filtroClase && l.Clasificacion_Final !== filtroClase) {
                return false;
            }
            if (filtroTierra === 'CON' && (l.Sabores?.tierra_pond || 0) <= 0) {
                return false;
            }
            if (filtroChoclo === 'CON' && (l.Sabores?.choclo_pond || 0) <= 0) {
                return false;
            }
            if (filtroCombustible === 'CON' && (l.Sabores?.combustible_pond || 0) <= 0) {
                return false;
            }
            if (q) {
                const matchLote = (l.Lote || '').toLowerCase().includes(q);
                const matchCam = (l.Camaronera || '').toLowerCase().includes(q);
                const matchPis = (l.Piscina || '').toLowerCase().includes(q);
                const matchTalla = (l.Talla_Display || '').toLowerCase().includes(q);
                if (!matchLote && !matchCam && !matchPis && !matchTalla) return false;
            }
            return true;
        })
        .map((l) => {
            const p = l.Porcentajes_Procesadas || {};
            const brq = l.Branquias || {};
            return {
                lote: l.Lote,
                fecha: l.Fecha_Display || '-',
                camaronera: l.Camaronera || 'Desconocida',
                piscina: l.Piscina || '-',
                talla: l.Talla_Display || '-',
                librasRecibidas: l.Libras_Recibidas || 0,
                frescoSanoPct: l.Calidad?.fresco_sano_pond || 0,
                mudadoPct: l.Calidad?.mudado_pond || 0,
                flacidoPct: l.Calidad?.flacido_pond || 0,
                cabFlojaPct: l.Calidad?.cab_floja_pond || 0,
                hepatopancreasPct: l.Calidad?.hepatopancreas_pond || 0,
                cabezaNaranjaPct: l.Calidad?.cabeza_naranja_pond || 0,
                ataqueBactPct: l.Calidad?.hongo_leve_pond || 0,
                branquiasOscurasPct: brq.tiene_dato ? (brq.total || 0) : null,
                tierraPct: l.Sabores?.tierra_pond || 0,
                chocloPct: l.Sabores?.choclo_pond || 0,
                combustiblePct: l.Sabores?.combustible_pond || 0,
                pctA: p.A || 0,
                pctB: p.B || 0,
                pctC: p.C || 0,
                pctD: p.D || 0,
                pctColaRechazo: p.ColaRechazo || 0,
                pctDesviacionDescarte: p.NoAsignado || 0
            };
        })
        .sort((a, b) => (b.librasRecibidas - a.librasRecibidas));
}
