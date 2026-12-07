/**
 * Configuración global del dashboard gerencial OMARSA.
 * Define rutas de CSV, separadores por archivo, años operativos (2024-2030),
 * umbrales de operación y colores de la paleta.
 */

export const CONFIG_ARCHIVOS = {
    liquidaciones: {
        clave: 'liquidaciones',
        nombre: 'OMIPROD0016_tblControlDeLotesTmp.csv',
        rutas: ['./OMIPROD0016_tblControlDeLotesTmp.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: false
    },
    sabores: {
        clave: 'sabores',
        nombre: 'Sabor_Desglosado_Validado.csv',
        rutas: ['./Sabor_Desglosado_Validado.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: false
    },
    metabisulfito: {
        clave: 'metabisulfito',
        nombre: 'Metabisulfito_Validado.csv',
        rutas: ['./Metabisulfito_Validado.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: false
    },
    branquias: {
        clave: 'branquias',
        nombre: 'Reporte_Branquias_Oscuras.csv',
        rutas: ['./Reporte_Branquias_Oscuras.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: false
    },
    recepcion: {
        clave: 'recepcion',
        nombre: 'INFROMACION RECEPCION.csv',
        rutas: ['./INFROMACION RECEPCION.csv', './INFORMACION RECEPCION.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: true
    },
    tallado: {
        clave: 'tallado',
        nombre: 'OMICCMI0001_TblPlantaAnalisisDetalle.csv',
        rutas: ['./OMICCMI0001_TblPlantaAnalisisDetalle.csv'],
        separadorColumna: ';',
        separadorDecimal: '.',
        opcional: true
    }
};

export const RANGO_ANIOS_OPERATIVOS = {
    min: 2024,
    max: 2030
};

export const UMBRALES = {
    esperaCriticaHoras: 8,
    minLotesMuestraMapaCalor: 3,
    frescoYSanoMinimoClaseA: 60,
    frescoYSanoMinimoTalla: 46,
    claseAVerdeMinimo: 60,
    claseAAmarilloMinimo: 40,
    flacidoMasCabFlojaMaxReferencia: 15
};

export const PALETA_COLORES = {
    claseA: '#10b981',
    claseB: '#f59e0b',
    claseC: '#ef4444',
    claseD: '#6366f1',
    rechazo: '#475569',
    noAsignado: '#cbd5e1',
    fresco: '#0d9488',
    combustible: '#4f46e5',
    tierra: '#f59e0b',
    choclo: '#eab308',
    mangle: '#8b5cf6',
    gallinaza: '#ec4899',
    alertaCritica: '#dc2626',
    neutroGris: '#94a3b8'
};

export const CONFIG_ARCHIVOS = {
  liquidaciones: { ruta: './OMIPROD0016_tblControlDeLotesTmp.csv', separador: ';', obligatoria: true },
  sabores:       { ruta: './Sabor_Desglosado_Validado.csv', separador: ';', obligatoria: true },
  metabisulfito: { ruta: './Metabisulfito_Validado.csv', separador: ';', obligatoria: true },
  branquias:     { ruta: './Reporte_Branquias_Oscuras.csv', separador: ';', obligatoria: true },
  recepcion:     { ruta: './INFROMACION RECEPCION.csv', separador: ';', obligatoria: false },
  tallado:       { ruta: './OMICCMI0001_TblPlantaAnalisisDetalle.csv', separador: ';', obligatoria: false },
  bloqueos:      { ruta: './BLOQUEOS.csv', separador: ';', obligatoria: false } // <-- NUEVO
};
