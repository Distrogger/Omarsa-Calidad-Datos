/**
 * Cálculos puros para la Matriz Organoléptica por Lote, Camaronera y Piscina.
 * Incluye Libras Recibidas, % Fresco Sano, Hepatopáncreas, Cabeza Naranja,
 * Muda, Ataque Bacteriano, Sabor a Choclo, Branquias Oscuras unificadas
 * y distribución % sobre Libras Procesadas cerrando al 100%.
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
            const boml = l.Branquias?.boml ?? 0;
            const bol = l.Branquias?.bol ?? 0;
            const bof = l.Branquias?.bof ?? 0;
            const branquiasTotal = l.Branquias?.total ?? (boml + bol + bof);

            return {
                lote: l.Lote,
                fecha: l.Fecha_Display,
                fechaIso: l.Fecha_Llegada,
                camaronera: l.Camaronera,
                piscina: l.Piscina,
                librasRecibidas: l.Libras_Recibidas || 0,
                librasProcesadas: l.Libras_Procesadas || 0,
                frescoSanoPct: l.Calidad?.fresco_sano_pond || 0,
                metabisulfitoPct: l.Calidad?.metabisulfito_pond || 0,
                flacidoPct: l.Calidad?.flacido_pond || 0,
                cabFlojaPct: l.Calidad?.cab_floja_pond || 0,
                hepatopancreasPct: l.Calidad?.hepatopancreas_pond || 0,
                cabezaNaranjaPct: l.Calidad?.cabeza_naranja_pond || 0,
                mudadoPct: l.Calidad?.mudado_pond || 0,
                ataqueBactPct: l.Calidad?.hongo_leve_pond || 0,
                tierraPct: l.Sabores?.tierra_pond || 0,
                chocloPct: l.Sabores?.choclo_pond || 0,
                combustiblePct: l.Sabores?.combustible_pond || 0,
                branquiasOscurasPct: branquiasTotal,
                pctA: p.A,
                pctTalla: p.B,
                pctC: p.C,
                pctD: p.D,
                pctColaRechazo: p.ColaRechazo,
                pctNoAsignado: p.NoAsignado
            };
        });
}
