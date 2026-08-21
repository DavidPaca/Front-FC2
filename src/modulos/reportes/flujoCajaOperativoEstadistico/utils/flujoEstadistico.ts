// ════════════════════════════════════════════════════════════════
// Cálculos de presentación del Flujo de Caja Operativo Estadístico.
//
// Funciones puras portadas del prototipo MOCKUP/FLUJO OPERATIVO. El backend
// entrega los datos por rubro; las agregaciones, el semáforo de confianza y
// todas las métricas de backtesting se resuelven aquí (mismo reparto de
// responsabilidades acordado en docs/contrato-gestion-riesgo.md).
// ════════════════════════════════════════════════════════════════
import {
    BacktestRubroVM,
    BacktestVM,
    BacktestingResponseDTO,
    ConfianzaVM,
    Horizonte,
    IntervaloDTO,
    ProyeccionResponseDTO,
    RubroProyeccionDTO,
    SendaAgregadaVM,
    SendaResponseDTO,
} from "../../../../types/flujoCajaOperativoEstadistico";

/** Paleta compartida con el resto de reportes del proyecto. */
export const COLORES = {
    entrada: "#10b981",
    entradaOscuro: "#059669",
    salida: "#ef4444",
    salidaOscuro: "#dc2626",
    neutro: "#3b82f6",
    alerta: "#f59e0b",
    texto: "#1e293b",
    textoTenue: "#64748b",
    grilla: "#eef1f6",
};

export const HORIZONTES: { value: Horizonte; label: string }[] = [
    { value: "M", label: "Mensual" },
    { value: "T", label: "Trimestral" },
    { value: "A", label: "Anual" },
];

// ── Formato ─────────────────────────────────────────────────────

const nf = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 0 });

/** Entero con separador de miles. Ej.: 1234567 → "1.234.567". */
export const fmt = (n: number): string => nf.format(Math.round(n || 0));

/** Entero con signo explícito. Ej.: -1234 → "−1.234". */
export const sgn = (n: number): string => (n >= 0 ? "+" : "−") + fmt(Math.abs(n || 0));

/** Monto en dólares. Ej.: 1234567 → "$1.234.567". */
export const fUSD = (n: number, conSigno = false): string =>
    conSigno ? (n >= 0 ? "+" : "−") + "$" + fmt(Math.abs(n || 0)) : "$" + fmt(n || 0);

/** Millones con un decimal, para los ejes del abanico. */
export const fMillones = (n: number): string => (n / 1e6).toFixed(1);

/** Capitaliza la primera letra de una etiqueta de período. */
export const capitalizar = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// ── Semáforo de confianza ───────────────────────────────────────

/**
 * Combina capacidad predictiva (MASE) con diagnóstico de residuos
 * (Ljung-Box). Un p-valor bajo indica estructura que el modelo no capturó.
 */
export const conf = (r: { mase: number | null; ljungBoxP: number | null }): ConfianzaVM => {
    if (r.mase === null || r.mase >= 1.0) {
        return { nivel: "Baja", color: COLORES.salida, detalle: "No supera al modelo ingenuo" };
    }
    if (r.ljungBoxP !== null && r.ljungBoxP < 0.05) {
        return { nivel: "Media", color: COLORES.alerta, detalle: "Residuos con estructura remanente" };
    }
    if (r.mase < 0.7) {
        return { nivel: "Alta", color: COLORES.entrada, detalle: "Buen ajuste fuera de muestra" };
    }
    return { nivel: "Media", color: COLORES.alerta, detalle: "Ajuste aceptable" };
};

// ── Agregaciones del estado de flujo ────────────────────────────

/** Intervalo del rubro para el horizonte seleccionado. */
export const intervalo = (r: RubroProyeccionDTO, h: Horizonte): IntervaloDTO =>
    h === "M" ? r.mensual : h === "T" ? r.trimestral : r.anual;

/** Suma de las proyecciones puntuales de una lista de rubros. */
export const totalProyectado = (rubros: RubroProyeccionDTO[], h: Horizonte): number =>
    rubros.reduce((a, r) => a + intervalo(r, h).proyeccion, 0);

/**
 * Semiancho del intervalo agregado, compuesto en varianza suponiendo errores
 * independientes entre rubros. No es la suma de los semianchos individuales.
 */
export const sigmaAgregada = (rubros: RubroProyeccionDTO[], h: Horizonte): number =>
    Math.sqrt(
        rubros.reduce((a, r) => {
            const v = intervalo(r, h);
            return a + Math.pow((v.hi80 - v.lo80) / 2, 2);
        }, 0)
    );

/** Rubros ordenados por magnitud de la proyección, de mayor a menor. */
export const ordenarPorMagnitud = (rubros: RubroProyeccionDTO[], h: Horizonte): RubroProyeccionDTO[] =>
    [...rubros].sort((a, b) => Math.abs(intervalo(b, h).proyeccion) - Math.abs(intervalo(a, h).proyeccion));

/**
 * Igual que ordenarPorMagnitud, pero los rubros "Otros" (p. ej. "Otros
 * ingresos", "Otros gastos y pérdidas") se muestran al final del grupo,
 * sin importar su magnitud.
 */
export const ordenarConOtrosAlFinal = (rubros: RubroProyeccionDTO[], h: Horizonte): RubroProyeccionDTO[] => {
    const ordenados = ordenarPorMagnitud(rubros, h);
    const esOtros = (r: RubroProyeccionDTO) => /otros/i.test(r.rubro);
    return [...ordenados.filter((r) => !esOtros(r)), ...ordenados.filter(esOtros)];
};

/** Totales de entradas, salidas y flujo neto para el horizonte activo. */
export const calcularTotales = (proyeccion: ProyeccionResponseDTO | null, h: Horizonte) => {
    const rubros = proyeccion?.rubros ?? [];
    const entradas = rubros.filter((r) => r.tipo === "E");
    const salidas = rubros.filter((r) => r.tipo === "S");
    const totalEntradas = totalProyectado(entradas, h);
    const totalSalidas = totalProyectado(salidas, h);
    const neto = totalEntradas - totalSalidas;
    const saldoInicial = proyeccion?.saldoInicial ?? 0;

    return {
        entradas,
        salidas,
        totalEntradas,
        totalSalidas,
        neto,
        saldoInicial,
        saldoFinal: saldoInicial + neto,
        sigmaEntradas: sigmaAgregada(entradas, h),
        sigmaSalidas: sigmaAgregada(salidas, h),
        sigmaNeto: proyeccion?.sigmaNeto?.[h] ?? 0,
        /** Variación del neto frente al saldo inicial, en %. */
        variacionPct: saldoInicial ? (neto / saldoInicial) * 100 : 0,
    };
};

// ── Senda proyectada (gráfico de abanico) ───────────────────────

/**
 * Agrega la senda de todos los rubros con su signo (entradas suman, salidas
 * restan) y compone la banda en varianza. La banda del agregado es más
 * estrecha que la suma de las bandas individuales: supone independencia.
 */
export const construirSenda = (data: SendaResponseDTO | null): SendaAgregadaVM => {
    if (!data || !data.rubros.length) return { senda: [], lo: [], hi: [], meses: [] };

    const n = data.rubros[0].senda.length;
    const senda: number[] = [];
    const lo: number[] = [];
    const hi: number[] = [];

    for (let i = 0; i < n; i++) {
        let neto = 0;
        let varianza = 0;
        data.rubros.forEach((r) => {
            const signo = r.tipo === "E" ? 1 : -1;
            neto += signo * r.senda[i];
            varianza += Math.pow((r.sendaHi[i] - r.sendaLo[i]) / 2, 2);
        });
        const sd = Math.sqrt(varianza);
        senda.push(neto);
        lo.push(neto - sd);
        hi.push(neto + sd);
    }

    return { senda, lo, hi, meses: data.meses };
};

// ── Backtesting ─────────────────────────────────────────────────

/**
 * Contrasta lo proyectado contra lo efectivamente registrado. Devuelve el
 * detalle por rubro (error, desviación normalizada, cobertura del intervalo,
 * contribución al error) y los agregados del período.
 *
 * El backend solo entrega el valor real de cada rubro; todo lo demás se
 * deriva aquí a partir del intervalo mensual que ya trajo la proyección.
 */
export const construirBacktest = (
    proyeccion: ProyeccionResponseDTO | null,
    backtesting: BacktestingResponseDTO | null
): BacktestVM | null => {
    if (!proyeccion || !backtesting) return null;

    const reales = new Map(backtesting.rubros.map((r) => [r.rubro, r.real]));

    const rubros: BacktestRubroVM[] = proyeccion.rubros
        .filter((r) => reales.has(r.rubro))
        .map((r) => {
            const v = r.mensual;
            const real = reales.get(r.rubro) as number;
            const sigma = (v.hi80 - v.lo80) / 2;
            const error = real - v.proyeccion;
            return {
                rubro: r.rubro,
                tipo: r.tipo,
                modelo: r.modelo,
                confianza: conf(r),
                proyeccion: v.proyeccion,
                real,
                error,
                sigma,
                z: sigma > 0 ? error / sigma : 0,
                dentro: v.lo80 <= real && real <= v.hi80,
                abs: Math.abs(error),
                pct: 0,
            };
        });

    if (!rubros.length) return null;

    const suma = (l: BacktestRubroVM[], k: "proyeccion" | "real" | "abs") =>
        l.reduce((a, x) => a + x[k], 0);

    const entradas = rubros.filter((x) => x.tipo === "E");
    const salidas = rubros.filter((x) => x.tipo === "S");

    const entradasProyectado = suma(entradas, "proyeccion");
    const entradasReal = suma(entradas, "real");
    const salidasProyectado = suma(salidas, "proyeccion");
    const salidasReal = suma(salidas, "real");

    const netoProyectado = entradasProyectado - salidasProyectado;
    const netoReal = entradasReal - salidasReal;
    const errorNeto = netoReal - netoProyectado;
    const totalAbs = suma(rubros, "abs");

    const orden = [...rubros]
        .sort((a, b) => b.abs - a.abs)
        .map((x) => ({ ...x, pct: totalAbs ? (100 * x.abs) / totalAbs : 0 }));

    return {
        rubros,
        orden,
        netoProyectado,
        netoReal,
        errorNeto,
        bruto: entradasReal + salidasReal,
        totalAbs,
        entradasProyectado,
        entradasReal,
        salidasProyectado,
        salidasReal,
        dentro: rubros.filter((x) => x.dentro).length,
        n: rubros.length,
        zAbsPromedio: rubros.reduce((a, x) => a + Math.abs(x.z), 0) / rubros.length,
        factorCompensacion: errorNeto !== 0 ? totalAbs / Math.abs(errorNeto) : 0,
        signoAcertado: rubros.filter((x) => x.proyeccion >= 0 === x.real >= 0).length,
    };
};
