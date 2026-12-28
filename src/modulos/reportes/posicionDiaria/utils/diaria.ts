import {
    MetodoDiario,
    ModoSeleccion,
    MotorFCColchonDTO,
    MotorFCOperacionTesoreriaDTO,
    MotorFCProyeccionDiariaDTO,
    MotorFCTramoDTO,
    RubroOperacion,
} from "../../../../types/motorFC";

// ── Catálogos (motor_fc/core/seleccion_diaria.py) ───────────────

export const SUPUESTOS: RubroOperacion[] = ["inversiones", "oblig"];

export const METODOS: Record<MetodoDiario, string> = {
    auto: "Automático (selección vigente)",
    rw: "Paseo aleatorio",
    deriva: "Deriva",
    ingenuo: "Ingenuo estacional (semana)",
    calendario: "Regresión de calendario",
    ets: "Suavizamiento exponencial (ETS)",
    arima: "ARIMA estacional",
    arimax: "ARIMAX con calendario",
    theta: "Theta",
    mstl: "MSTL (semana y mes)",
    tbats: "TBATS (semana y mes)",
    gbm: "Gradient boosting",
    ensamble: "Ensamble de los 3 mejores",
};

export const METODO_CORTO: Record<string, string> = {
    rw: "Paseo aleatorio",
    deriva: "Deriva",
    ingenuo: "Ingenuo semanal",
    calendario: "Calendario",
    ets: "ETS",
    arima: "ARIMA",
    arimax: "ARIMAX",
    theta: "Theta",
    mstl: "MSTL",
    tbats: "TBATS",
    gbm: "Gradient boosting",
    ensamble: "Ensamble",
};

export const MODO_SELECCION: Record<ModoSeleccion, string> = {
    rapido: "rápido",
    completo: "completo",
    personalizado: "personalizado",
};

/** Grupos de tramos en el orden del horizonte; el motor elige un método por grupo. */
export const gruposDe = (tramos: MotorFCTramoDTO[]): string[] => Array.from(new Set(tramos.map((t) => t.grupo)));

export const nombreTramo = (t: MotorFCTramoDTO): string =>
    t.tramo[0] === "D" ? `Día ${t.tramo.slice(1)}` : t.tramo[0] === "S" ? `Semana ${t.tramo.slice(1)}` : "Mes siguiente";

// ── Fechas ("yyyy-MM-dd", sin pasar por la zona horaria) ───────

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

const partes = (iso: string) => ({ a: Number(iso.slice(0, 4)), m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) });

/** "2026-05-31" → "31 de mayo de 2026". */
export const fLarga = (iso: string): string => {
    const { a, m, d } = partes(iso);
    return `${d} de ${MESES[m - 1]} de ${a}`;
};

/** "2026-05-31" → "31 may". */
export const fDiaMes = (iso: string): string => {
    const { m, d } = partes(iso);
    return `${d} ${MESES_CORTOS[m - 1]}`;
};

/** "2026-06-01" → "lun 1". */
export const fDiaSemana = (iso: string): string => {
    const { a, m, d } = partes(iso);
    return `${DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]} ${d}`;
};

export const mesCorto = (iso: string): string => MESES_CORTOS[partes(iso).m - 1];

/** Instante ISO con zona (generadaEn, iniciadaEn) → "23/12/2026 02:40" en la hora local. */
export const fFechaHora = (iso: string | null | undefined): string =>
    iso
        ? new Date(iso).toLocaleString("es-EC", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).replace(",", "")
        : "";

export const fHora = (d: Date | null | undefined): string => (d ? d.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit", hour12: false }) : "");

// ── Respuesta del motor ─────────────────────────────────────────

const dia = (s: string | null | undefined) => (s ? s.slice(0, 10) : s);

/** La API devuelve DateTime ("2026-05-31T00:00:00"): todo a "yyyy-MM-dd". */
export const normalizar = (D: MotorFCProyeccionDiariaDTO): MotorFCProyeccionDiariaDTO => ({
    ...D,
    corte: D.corte.slice(0, 10),
    fechas: D.fechas.map((f) => f.slice(0, 10)),
    historia: { ...D.historia, fechas: D.historia.fechas.map((f) => f.slice(0, 10)) },
    operacionesProgramadas: (D.operacionesProgramadas ?? []).map((o) => ({ ...o, fecha: o.fecha.slice(0, 10) })),
    colchon: D.colchon && {
        ...D.colchon,
        primerDiaPorDebajo: dia(D.colchon.primerDiaPorDebajo) ?? null,
        fechaSaldoMinimo: D.colchon.fechaSaldoMinimo.slice(0, 10),
    },
});

/**
 * Quita de la respuesta el efecto de sus operaciones programadas, aplica las de
 * la pantalla y recalcula neto, saldo y colchón por día y por tramo. Son
 * aditivas y no cambian los modelos: el resultado coincide con lo que
 * calcularía el motor y no hace falta volver a consultarlo.
 */
export const aplicar = (
    D: MotorFCProyeccionDiariaDTO,
    operaciones: MotorFCOperacionTesoreriaDTO[],
    colchon: number | null
): MotorFCProyeccionDiariaDTO => {
    const n = D.fechas.length;
    const idx = new Map(D.fechas.map((f, i) => [f, i]));
    const porRubro = (ops: MotorFCOperacionTesoreriaDTO[], clave: string) => {
        const v = new Array<number>(n).fill(0);
        ops.forEach((o) => {
            const i = idx.get(o.fecha);
            if (o.rubro === clave && i != null) v[i] += Number(o.monto) || 0;
        });
        return v;
    };
    const porTramo = (d: number[]) => D.tramos.map((t) => d.slice(t.desde - 1, t.hasta).reduce((a, x) => a + x, 0));

    const rubros = D.rubros.map((r) => {
        if (!SUPUESTOS.includes(r.clave as RubroOperacion)) return r;
        const delMotor = porRubro(D.operacionesProgramadas, r.clave);
        const deLaPantalla = porRubro(operaciones, r.clave);
        const diario = r.diario.map((x, i) => x - delMotor[i] + deLaPantalla[i]);
        return { ...r, diario, porTramo: porTramo(diario) };
    });

    const neto = new Array<number>(n).fill(0);
    rubros.forEach((r) => r.diario.forEach((x, i) => (neto[i] += x)));
    const saldo: number[] = [];
    neto.reduce((s, x) => {
        saldo.push(s + x);
        return s + x;
    }, D.saldoInicial);

    let min = Infinity;
    let iMin = 0;
    saldo.forEach((v, i) => {
        if (D.opera[i] && v < min) {
            min = v;
            iMin = i;
        }
    });
    let resumen: MotorFCColchonDTO | null = null;
    if (colchon != null) {
        const bajo = saldo.map((v, i) => !!D.opera[i] && v < colchon);
        const primer = bajo.indexOf(true);
        resumen = {
            valor: colchon,
            diasPorDebajo: bajo.filter(Boolean).length,
            primerDiaPorDebajo: primer >= 0 ? D.fechas[primer] : null,
            saldoMinimo: min,
            fechaSaldoMinimo: D.fechas[iMin],
        };
    }

    return {
        ...D,
        rubros,
        operacionesProgramadas: operaciones,
        neto: { diario: neto, porTramo: porTramo(neto) },
        saldo: { diario: saldo, cierreTramo: D.tramos.map((t) => saldo[t.hasta - 1]) },
        colchon: resumen,
    };
};
