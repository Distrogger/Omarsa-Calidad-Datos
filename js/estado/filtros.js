/**
 * Estado global de filtros, rango por defecto del mes actual,
 * historial global y chips de interacción por gráfica/tabla.
 */

export function obtenerRangoMesActual(_datos) {
    return {
        desde: '2026-11-01',
        hasta: '2026-11-30'
    };
}

export function crearEstadoInicial(datos) {
    const rango = obtenerRangoMesActual(datos);
    return {
        paginaActiva: 1,
        global: {
            fechaDesde: rango.desde,
            fechaHasta: rango.hasta,
            camaronera: 'TODAS',
            clase: 'TODAS'
        },
        pagina1: {
            vistaActiva: 'matriz', // 'matriz' | 'ranking'
            camaroneraSeleccionada: null,
            claseGrafica: null,
            busquedaMatriz: ''
        },
        pagina2: {
            camaroneraSeleccionada: null,
            modoTendencia: 'atipicos' // 'atipicos' | 'combustible'
        },
        pagina3: {
            turno: 'TODOS', // 'TODOS' | 'DIA' | 'NOCHE'
            flujo: 'TODOS', // 'TODOS' | 'DIRECTO' | 'FRACCIONADO'
            diaSemana: null, // 0..6
            bloque2h: null, // 0, 2, 4..22
            loteSeleccionado: null,
            metricaDispersion: 'defectos' // 'defectos' | 'fresco'
        }
    };
}

export function getFilteredData(datos, estado) {
    const { fechaDesde, fechaHasta, camaronera, clase } = estado.global;

    const pasaFiltroBase = (item) => {
        if (fechaDesde && (!item.Fecha_Llegada || item.Fecha_Llegada < fechaDesde)) {
            return false;
        }
        if (fechaHasta && (!item.Fecha_Llegada || item.Fecha_Llegada > fechaHasta)) {
            return false;
        }
        if (camaronera && camaronera !== 'TODAS' && item.Camaronera !== camaronera) {
            return false;
        }
        if (clase && clase !== 'TODAS' && item.Clasificacion_Final !== clase) {
            return false;
        }
        return true;
    };

    const consolidadoFiltrado = (datos.consolidado || []).filter(pasaFiltroBase);
    const recepcionFiltrada = (datos.soloRecepcion || []).filter(pasaFiltroBase);

    return {
        consolidadoFiltrado,
        recepcionFiltrada
    };
}
