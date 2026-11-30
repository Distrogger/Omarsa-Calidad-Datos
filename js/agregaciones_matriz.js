/**
 * Cálculos puros para la Matriz Organoléptica por Lote, Camaronera y Piscina.
 * Incluye % Cola/Rechazo sobre Libras Procesadas y columna No asignado al 100%.
 */

export function calcularFilasMatriz(lotesFiltrados, opciones = {}) {
    const { camaroneraFiltro = null, claseFiltro = null, textoBusqueda = '' } = opciones;
    const query = (textoBusqueda || '').trim().toLowerCase();

    return lotesFiltrados
        .filter((l) => {
            if (camaroneraFiltro && l.Camaronera !== camaroneraFiltro) {
                return false;
            }
            if (claseFiltro) {
                const idx = { A: 'A', Talla: 'B', B: 'B', C: 'C', D: 'D' }[claseFiltro] || claseFiltro;
                if ((l.Clases?.[idx] || 0) <= 0) {
                    return false;
                }
            }
            if (query) {
                const campos = [
                    l.Lote,
                    l.Fecha_Display,
                    l.Camaronera,
                    l.Piscina,
                    l.Clasificacion_Final
                ].join(' ').toLowerCase();
                if (!campos.includes(query)) {
                    return false;
                }
            }
            return true;
        })
        .map((l) => {
            const p = l.Porcentajes_Procesadas || {
                A: 0, B: 0, C: 0, D: 0, ColaRechazo: 0, NoAsignado: 0
            };
            return {
                lote: l.Lote,
                fecha: l.Fecha_Display,
                fechaIso: l.Fecha_Llegada,
                camaronera: l.Camaronera,
                piscina: l.Piscina,
                librasProcesadas: l.Libras_Procesadas || 0,
                frescoSanoPct: l.Calidad?.fresco_sano_pond || 0,
                metabisulfitoPct: l.Calidad?.metabisulfito_pond || 0,
                flacidoPct: l.Calidad?.flacido_pond || 0,
                cabFlojaPct: l.Calidad?.cab_floja_pond || 0,
                melanosisPct: l.Calidad?.melanosis_pond || 0,
                tierraPct: l.Sabores?.tierra_pond || 0,
                combustiblePct: l.Sabores?.combustible_pond || 0,
                bomlPct: l.Branquias?.boml ?? 0,
                bolPct: l.Branquias?.bol ?? 0,
                bofPct: l.Branquias?.bof ?? 0,
                pctA: p.A,
                pctTalla: p.B,
                pctC: p.C,
                pctD: p.D,
                pctColaRechazo: p.ColaRechazo,
                pctNoAsignado: p.NoAsignado
            };
        });
}
