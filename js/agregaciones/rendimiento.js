/**
 * Cálculos puros de rendimiento industrial, cascada de pérdida de valor
 * y distribución de clases A, Talla (B), C y D (sin tocar el DOM).
 */

export function calcularRendimientoYDistribucion(lotesFiltrados) {
    let librasRecibidas = 0;
    let librasProcesadas = 0;
    let basura = 0;
    let rechazo = 0;
    let valorLiquidado = 0;

    const clases = { A: 0, B: 0, C: 0, D: 0 };

    lotesFiltrados.forEach((l) => {
        librasRecibidas += l.Libras_Recibidas || 0;
        librasProcesadas += l.Libras_Procesadas || 0;
        basura += l.Basura || 0;
        rechazo += l.Rechazo || 0;
        valorLiquidado += l.Valor_Total || 0;

        clases.A += l.Clases?.A || 0;
        clases.B += l.Clases?.B || 0;
        clases.C += l.Clases?.C || 0;
        clases.D += l.Clases?.D || 0;
    });

    const rendimientoPct = librasRecibidas > 0 ? (librasProcesadas / librasRecibidas) * 100 : 0;
    const mermaRestante = Math.max(0, librasRecibidas - librasProcesadas - basura - rechazo);

    const cascada = {
        baseLibras: librasRecibidas,
        etiquetas: ['Recibido (100%)', 'Basura', 'Rechazo / Cola', 'Merma / Diferencia', 'Procesado'],
        porcentajes: [
            librasRecibidas > 0 ? 100 : 0,
            librasRecibidas > 0 ? (basura / librasRecibidas) * 100 : 0,
            librasRecibidas > 0 ? (rechazo / librasRecibidas) * 100 : 0,
            librasRecibidas > 0 ? (mermaRestante / librasRecibidas) * 100 : 0,
            rendimientoPct
        ],
        libras: [
            librasRecibidas,
            basura,
            rechazo,
            mermaRestante,
            librasProcesadas
        ]
    };

    const totalClases = clases.A + clases.B + clases.C + clases.D;
    const distribucionClases = {
        totalLibras: totalClases,
        codigos: ['A', 'B', 'C', 'D'],
        etiquetas: ['Clase A', 'Talla (B)', 'Clase C', 'Clase D'],
        libras: [clases.A, clases.B, clases.C, clases.D],
        porcentajes: [
            totalClases > 0 ? (clases.A / totalClases) * 100 : 0,
            totalClases > 0 ? (clases.B / totalClases) * 100 : 0,
            totalClases > 0 ? (clases.C / totalClases) * 100 : 0,
            totalClases > 0 ? (clases.D / totalClases) * 100 : 0
        ]
    };

    return {
        librasRecibidas,
        librasProcesadas,
        rendimientoPct,
        valorLiquidado,
        cascada,
        distribucionClases
    };
}
