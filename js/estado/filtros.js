/**
 * Estado global de filtros, rango por defecto de noviembre 2026,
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
            origenCamaronera: 'TODAS',
            camaronera: 'TODAS',
            tipoTratamiento: 'TODOS',
            clase: 'TODAS'
        },
        pagina1: {
            vistaActiva: 'matriz',
            camaroneraSeleccionada: null,
            claseGrafica: null,
            busquedaMatriz: ''
        },
        pagina2: {
            vistaActiva: 'matriz',
            camaroneraSeleccionada: null,
            modoTendencia: 'atipicos',
            busquedaMatriz: ''
        },
        pagina3: {
            turno: 'TODOS',
            flujo: 'TODOS',
            diaSemana: null,
            bloque2h: null,
            loteSeleccionado: null,
            busquedaLote: '',
            metricaDispersion: 'defectos'
        },
        pagina4: {
            procesoSeleccionado: 'ALL',
            tipoCosecha: 'ALL',
            metodo: 'ALL',
            turno: 'ALL',
            logistica: 'ALL',
            limiteInferior: 60,
            limiteAlerta: 80,
            itemSeleccionado: null,
            loteSeleccionado: null,
            filtroGrupo: {
                fecha: null,
                camaronera: null,
                metodo: null,
                turno: null,
                rangoId: null
            },
            busquedaLote: '',
            ordenTabla: 'FECHA_DESC',
            paginaActual: 1,
            tamanoPagina: 50
        },
        pagina5: {
            mes: null,
            cliente: null,
            talla: null,
            proceso: null,
            searchQuery: '',
            viewMode: 'rows',
            pageSize: 50,
            currentPage: 1,
            sortCol: 'peso',
            sortAsc: false
        }
    };
}

export function getFilteredData(datos, estado) {
    const {
        fechaDesde,
        fechaHasta,
        origenCamaronera,
        camaronera,
        tipoTratamiento,
        clase
    } = estado.global;

    const pasaFiltroBase = (item) => {
        if (fechaDesde && (!item.Fecha_Llegada || item.Fecha_Llegada < fechaDesde)) {
            return false;
        }
        if (fechaHasta && (!item.Fecha_Llegada || item.Fecha_Llegada > fechaHasta)) {
            return false;
        }
        if (origenCamaronera && origenCamaronera !== 'TODAS') {
            if (item.Origen_Camaronera !== origenCamaronera) {
                return false;
            }
        }
        if (camaronera && camaronera !== 'TODAS' && item.Camaronera !== camaronera) {
            return false;
        }
        if (tipoTratamiento && tipoTratamiento !== 'TODOS') {
            if (item.Tipo_Tratamiento !== tipoTratamiento) {
                return false;
            }
        }
        if (clase && clase !== 'TODAS' && item.Clasificacion_Final !== clase) {
            return false;
        }
        return true;
    };

    const consolidadoFiltrado = (datos.consolidado || []).filter(pasaFiltroBase);
    const recepcionFiltrada = (datos.soloRecepcion || []).filter(pasaFiltroBase);
    const talladoFiltrado = (datos.soloTallado || []).filter(pasaFiltroBase);
    const bloqueosFiltrados = ((datos.soloBloqueos && datos.soloBloqueos.registros) || []).filter(pasaFiltroBase);

    return {
        consolidadoFiltrado,
        recepcionFiltrada,
        talladoFiltrado,
        bloqueosFiltrados
    };
}
