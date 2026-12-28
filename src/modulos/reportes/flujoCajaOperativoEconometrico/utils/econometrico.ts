import {
    BaseRubros,
    HorizonteMotor,
    ModeloMotor,
    MotorFCProyeccionDTO,
    MotorFCRubroProyectadoDTO,
    NivelConfianzaMotor,
} from "../../../../types/motorFC";

// ── Formato ─────────────────────────────────────────────────────

const nf = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Monto en dólares, mismo formato que el Flujo de Caja Operativo. Ej.: "$1,234,567". */
export const usd = (n: number | null | undefined): string => (n == null ? "—" : (n < 0 ? "-$" : "$") + nf.format(Math.abs(Math.round(n))));

/** Monto con signo explícito. Ej.: "+$1,234". */
export const usdSigno = (n: number): string => (n >= 0 ? "+" : "-") + "$" + nf.format(Math.abs(Math.round(n)));

export const pct = (n: number): string => `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;

export const dec = (n: number | null | undefined, d = 2): string => (n == null ? "—" : n.toFixed(d));

export const decSigno = (n: number, d = 2): string => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(d)}`;

/** Fracción como porcentaje. Ej.: 0.125 → "12.5%". */
export const porcentaje = (f: number, d = 0): string => `${(f * 100).toFixed(d)}%`;

export const millones = (v: number, d = 1): string => `${(v / 1e6).toFixed(d)}M`;

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** Fin del mes desplazado `meses` desde "yyyy-MM-dd…", sin pasar por la zona horaria. */
export const finDeMes = (iso: string, meses = 0): string =>
    new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1 + meses + 1, 0)).toISOString().slice(0, 10);

/** "2026-05-31…" → "31/05/2026". */
export const fechaCorta = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** "2026-06-30" → "junio 2026". */
export const nombreMes = (iso: string): string => `${MESES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** Etiquetas cortas de los meses siguientes a un corte. Ej.: ["Jun 26", "Jul 26", …]. */
export const mesesDesde = (corte: string, n: number): string[] =>
    Array.from({ length: n }, (_, i) => {
        const f = finDeMes(corte, i + 1);
        return `${MESES_CORTOS[Number(f.slice(5, 7)) - 1]} ${f.slice(2, 4)}`;
    });

export const capitalizar = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Mes que proyecta un corte. Ej.: "2026-05-31" → "Junio 2026". */
export const periodoDeCorte = (corte: string): string => capitalizar(nombreMes(finDeMes(corte, 1)));

// ── Catálogos de los filtros ────────────────────────────────────

export const HORIZONTES: { value: HorizonteMotor; label: string; meses: number }[] = [
    { value: "MENSUAL", label: "Mensual (1 mes)", meses: 1 },
    { value: "TRIMESTRAL", label: "Trimestral (3 meses)", meses: 3 },
    { value: "ANUAL", label: "Anual (12 meses)", meses: 12 },
];

export const BASES: { value: BaseRubros; label: string; ayuda: string }[] = [
    {
        value: "devengado",
        label: "Devengado",
        ayuda: "Intereses, comisiones y gastos tal como se registran en resultados, aunque todavía no se hayan cobrado o pagado.",
    },
    {
        value: "caja",
        label: "Caja",
        ayuda: "Ajusta los resultados por lo pendiente de cobro y de pago para acercarse al dinero que efectivamente entra y sale.",
    },
];

// ── Modelos ─────────────────────────────────────────────────────

export const MODELOS: Record<ModeloMotor, { nombre: string; descripcion: string; color: string }> = {
    AutoETS: {
        nombre: "Suavizamiento exponencial (ETS)",
        descripcion: "Da más peso a los meses recientes y capta tendencia y estacionalidad.",
        color: "#2563eb",
    },
    AutoARIMA: {
        nombre: "ARIMA",
        descripcion: "Usa la relación de cada mes con los meses anteriores para seguir la inercia de la serie.",
        color: "#7c3aed",
    },
    SeasonalNaive: {
        nombre: "Ingenuo estacional",
        descripcion: "Repite el valor del mismo mes del año anterior. Es la referencia más simple.",
        color: "#64748b",
    },
    MediaEstacional: {
        nombre: "Media estacional (4 años)",
        descripcion: "Promedia el mismo mes de los últimos 4 años: estable frente a meses atípicos.",
        color: "#0d9488",
    },
    MediaEstacional3: {
        nombre: "Media estacional (3 años)",
        descripcion: "Promedia el mismo mes de los últimos 3 años: reacciona algo más rápido que la de 4.",
        color: "#0891b2",
    },
};

export const nombreModelo = (m: string): string => MODELOS[m as ModeloMotor]?.nombre ?? m;

/** Rubros de un tipo, del mayor al menor monto proyectado. */
export const rubrosPorMonto = (rubros: MotorFCRubroProyectadoDTO[], tipo: "ENTRADA" | "SALIDA") =>
    rubros.filter((r) => r.tipo === tipo).sort((a, b) => Math.abs(b.proyeccion.punto) - Math.abs(a.proyeccion.punto));

// ── Backtesting ─────────────────────────────────────────────────

export interface ContrasteRubro {
    rubro: string;
    cuentas: string;
    tipo: "ENTRADA" | "SALIDA";
    confianza: NivelConfianzaMotor;
    confianzaMotivo: string;
    proyectado: number;
    real: number;
    error: number;
    /** Error dividido por la desviación estándar implícita en el intervalo al 80%. */
    z: number;
    dentro: boolean;
    abs: number;
    /** Participación en la suma de errores absolutos. */
    parte: number;
}

/**
 * Proyección mensual de un corte contra lo registrado en el mes siguiente. El
 * real de cada rubro es el último valor observado al proyectar desde el corte
 * siguiente, con los mismos rubros y la misma base.
 */
export const backtest = (proyeccion: MotorFCProyeccionDTO, siguiente: MotorFCProyeccionDTO) => {
    const reales = new Map(siguiente.rubros.map((r) => [r.rubro, r.ultimoReal]));
    const filas = proyeccion.rubros
        .filter((r) => reales.has(r.rubro))
        .map((r) => {
            const real = reales.get(r.rubro) as number;
            const { punto, lo80, hi80 } = r.proyeccion;
            const sd = (hi80 - lo80) / 2 / Z80;
            const error = real - punto;
            return {
                rubro: r.rubro,
                cuentas: r.cuentas,
                tipo: r.tipo,
                confianza: r.confianza,
                confianzaMotivo: r.confianzaMotivo,
                proyectado: punto,
                real,
                error,
                z: sd > 0 ? error / sd : 0,
                dentro: lo80 <= real && real <= hi80,
                abs: Math.abs(error),
                parte: 0,
            };
        });
    const suma = (l: ContrasteRubro[], k: "proyectado" | "real" | "abs") => l.reduce((a, x) => a + x[k], 0);
    const ent = filas.filter((x) => x.tipo === "ENTRADA");
    const sal = filas.filter((x) => x.tipo === "SALIDA");
    const totalAbs = suma(filas, "abs");
    const orden = [...filas].sort((a, b) => b.abs - a.abs).map((x) => ({ ...x, parte: totalAbs ? x.abs / totalAbs : 0 }));
    const netoP = suma(ent, "proyectado") - suma(sal, "proyectado");
    const netoR = suma(ent, "real") - suma(sal, "real");
    const errNeto = netoR - netoP;
    return {
        orden,
        n: filas.length,
        entP: suma(ent, "proyectado"),
        entR: suma(ent, "real"),
        salP: suma(sal, "proyectado"),
        salR: suma(sal, "real"),
        netoP,
        netoR,
        errNeto,
        bruto: suma(ent, "real") + suma(sal, "real"),
        totalAbs,
        dentro: filas.filter((x) => x.dentro).length,
        zAbs: filas.length ? filas.reduce((a, x) => a + Math.abs(x.z), 0) / filas.length : 0,
        compensa: Math.abs(errNeto) > 0 ? totalAbs / Math.abs(errNeto) : null,
        signo: filas.filter((x) => (x.proyectado >= 0) === (x.real >= 0)).length,
    };
};

// ── Senda ───────────────────────────────────────────────────────

export const Z80 = 1.2815515655446004;

/**
 * Flujo neto mes a mes (entradas − salidas) con su banda al 80%. Entre rubros
 * se suponen errores independientes, igual que `consolidar` del motor.
 */
export const sendaNeta = (rubros: MotorFCRubroProyectadoDTO[]) => {
    const n = rubros[0]?.senda.length ?? 0;
    const entradas: number[] = [];
    const salidas: number[] = [];
    const neto: number[] = [];
    const lo: number[] = [];
    const hi: number[] = [];
    for (let i = 0; i < n; i++) {
        let e = 0;
        let s = 0;
        let varianza = 0;
        rubros.forEach((r) => {
            if (r.tipo === "ENTRADA") e += r.senda[i];
            else s += r.senda[i];
            varianza += Math.pow((r.sendaHi80[i] - r.sendaLo80[i]) / 2 / Z80, 2);
        });
        const semi = Z80 * Math.sqrt(varianza);
        entradas.push(e);
        salidas.push(s);
        neto.push(e - s);
        lo.push(e - s - semi);
        hi.push(e - s + semi);
    }
    return { entradas, salidas, neto, lo, hi };
};
