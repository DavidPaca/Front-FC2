import {
    AgenciaRiesgoDTO,
    GlobalParams,
    OverrideItem,
    MillerOrrResult,
    RiskStatus,
    MoResult,
} from "../../../types/gestionRiesgo";

// ══════════════════════════════════════════════════
// FORMATTERS
// ══════════════════════════════════════════════════

/** Formatea un valor en USD reales. Ej: fUSD(48000) -> "$48.000", fUSD(-1200,true) -> "-$1.200" */
export const fUSD = (v: number, sign = false): string => {
    const prefix = sign && v > 0 ? "+" : "";
    const negative = v < 0 ? "-" : "";
    return prefix + negative + "$" + Math.abs(Math.round(v)).toLocaleString("es-EC");
};

/** Formatea un porcentaje con un decimal. Ej: fP(85.2) -> "85.2%" */
export const fP = (v: number): string => v.toFixed(1) + "%";

// ══════════════════════════════════════════════════
// MODELO MILLER-ORR
// ══════════════════════════════════════════════════

/**
 * Unidades (obs. 9 del backend, resuelto): sig2/L/Z/H/bal/b se calculan y
 * muestran en USD reales, igual que las tablas fuente (MovimientosCajaOficina,
 * CupoEfectivo). No hay conversión de escala en ningún borde del módulo.
 */

/**
 * Cálculo base del modelo Miller-Orr.
 * spread = 3 · (3bσ² / 4i)^(1/3);  Z = L + spread/3;  H = L + spread
 */
export function millerOrr(b: number, sig2: number, i: number, L: number): MillerOrrResult {
    const spread = 3 * Math.cbrt((3 * b * sig2) / (4 * i));
    return { L, Z: L + spread / 3, H: L + spread, spread };
}

/** Promedio de σ² sobre el conjunto de agencias (base para escalar L). */
export function avgSig2(agencias: AgenciaRiesgoDTO[]): number {
    if (!agencias.length) return 0;
    return agencias.reduce((a, x) => a + x.sig2, 0) / agencias.length;
}

/**
 * Calcula el resultado Miller-Orr de una agencia aplicando globales y overrides.
 * Replica getMO(idx) del mockup: escala σ² relativa al promedio y aplica scale/override.
 * Nota: globals.i se ingresa como % diario (ej. 0.038) y aquí se divide entre 100.
 */
export function computeMO(
    idx: number,
    agencias: AgenciaRiesgoDTO[],
    globals: GlobalParams,
    overrides: OverrideItem[]
): MillerOrrResult {
    const ag = agencias[idx];
    const ov = overrides[idx] ?? { sig2: null, L: null };
    const i = (globals.i || 0.038) / 100;
    const sig2 = ov.sig2 !== null ? ov.sig2 : ag.sig2;
    const promedio = avgSig2(agencias) || sig2;
    const sigScale = sig2 / promedio;
    const L = ov.L !== null ? ov.L : globals.Lbase * sigScale * globals.scale;
    return millerOrr(globals.b, sig2, i, L);
}

/** Determina el estado de riesgo según la posición del saldo frente a L/H. */
export function riskStatus(bal: number, mo: MillerOrrResult): RiskStatus {
    if (bal <= mo.L * 0.8) return "critical";
    if (bal <= mo.L) return "under";
    if (bal >= mo.H) return "over";
    if (bal >= mo.H * 0.9) return "warn-high";
    return "ok";
}

/**
 * Construye la lista de resultados (equivale a recalcAll() del mockup).
 * balances y overrides son arreglos paralelos a agencias.
 */
export function buildMoResults(
    agencias: AgenciaRiesgoDTO[],
    balances: number[],
    overrides: OverrideItem[],
    globals: GlobalParams
): MoResult[] {
    return agencias.map((ag, i) => {
        const mo = computeMO(i, agencias, globals, overrides);
        const bal = balances[i] ?? ag.bal;
        const sig2 = overrides[i]?.sig2 !== null && overrides[i]?.sig2 !== undefined
            ? (overrides[i].sig2 as number)
            : ag.sig2;
        return { ...ag, bal, sig2, mo, status: riskStatus(bal, mo) };
    });
}
