// ************ TIPOS GESTIÓN DE RIESGO DE LIQUIDEZ (MILLER-ORR) ************

/**
 * Agencia con los datos financieros necesarios para el modelo Miller-Orr.
 * Cifras monetarias en USD reales.
 */
export interface AgenciaRiesgoDTO {
    agenciaID: number;
    nombre: string;
    bal: number;      // Saldo actual (USD)
    sig2: number;     // σ² Varianza de los flujos diarios (USD²)
    obs: number;      // N° de observaciones (días hábiles)
    ingProm: number;  // Ingreso promedio diario (USD)
    egrProm: number;  // Egreso promedio diario (USD)
}

/**
 * Parámetros globales del modelo (equivale a getGlobals() del mockup).
 * Cifras monetarias en USD reales (obs. 9 del backend, resuelto).
 */
export interface GlobalParams {
    b: number;      // Costo fijo por transferencia (USD)
    i: number;      // Tasa de interés diaria (%/día, valor tal como se ingresa: 0.038)
    Lbase: number;  // Saldo mínimo global base (USD)
    scale: number;  // Factor de escala de L por volatilidad (×)
}

/**
 * Override individual por agencia. null = usar valor global/base.
 */
export interface OverrideItem {
    sig2: number | null;
    L: number | null;
}

/**
 * Resultado del cálculo Miller-Orr para una agencia.
 */
export interface MillerOrrResult {
    L: number;       // Cupo mínimo
    Z: number;       // Cupo óptimo (punto de retorno)
    H: number;       // Cupo máximo
    spread: number;  // Amplitud del rango
}

/**
 * Estado de riesgo de una agencia según la posición de su saldo.
 */
export type RiskStatus = 'ok' | 'over' | 'warn-high' | 'under' | 'critical';

/**
 * Agencia + resultado Miller-Orr + estado (equivale a moResults del mockup).
 */
export interface MoResult extends AgenciaRiesgoDTO {
    mo: MillerOrrResult;
    status: RiskStatus;
}

/**
 * Escenario de prueba de estrés.
 */
export interface StressScenario {
    title: string;
    desc: string;
    shock: number;  // Variación aplicada al saldo (ej. -0.20 = -20%)
    color: string;  // Color tailwind/hex para la tarjeta
}

// ══════════════════════════════════════════════════════════════════════════
// CONTRATO DE SERVICIOS (backend) — ver docs/contrato-gestion-riesgo.md
// OPCIÓN A: el cálculo Miller-Orr (L/Z/H, redistribución, estrés) vive en el
// FRONT (millerOrr.ts). El backend solo entrega datos históricos y PERSISTE lo
// que el front calcula. El recálculo es en vivo; guardar es una acción explícita.
// ══════════════════════════════════════════════════════════════════════════

/**
 * Estado de riesgo tal como lo devuelve el backend (PascalCase).
 * Mapear a RiskStatus del front con ESTADO_RIESGO_MAP.
 */
export type EstadoRiesgo = 'EnRango' | 'SobreMaximo' | 'CercaMaximo' | 'BajoMinimo' | 'Critico';

/** Mapeo del enum del backend al estado interno del front. */
export const ESTADO_RIESGO_MAP: Record<EstadoRiesgo, RiskStatus> = {
    EnRango: 'ok',
    SobreMaximo: 'over',
    CercaMaximo: 'warn-high',
    BajoMinimo: 'under',
    Critico: 'critical',
};

// ───────── 1. GET /GestionRiesgo/GetDatosModelo ─────────

/** Estadísticas históricas de una agencia (cifras en USD reales). */
export interface DatoAgenciaDTO {
    agenciaID: number;
    nombre: string;
    ingProm: number;      // Ingreso promedio diario
    egrProm: number;      // Egreso promedio diario
    sig2: number;         // σ² Varianza
    obs: number;          // N° observaciones
    maxFlujoPos: number;  // Máximo flujo positivo
    maxFlujoNeg: number;  // Máximo flujo negativo (valor negativo)
    saldoActual: number;  // Saldo actual de la agencia
}

/** Bin del histograma de distribución de flujos. */
export interface DistribucionBinDTO {
    label: string;        // Etiqueta del bin (ej. "−20", ">60")
    rangoDesde: number;
    rangoHasta: number;
    porcentaje: number;   // % de observaciones en el bin
}

/** Volatilidad relativa por día hábil. */
export interface VolatilidadDiaDTO {
    dia: string;          // "Lunes" … "Viernes"
    factor: number;       // Factor de volatilidad relativo (×)
}

/** Resumen/KPIs del período analizado. */
export interface ResumenModeloDTO {
    agenciasAnalizadas: number;
    totalObservaciones: number;
    flujoPromedioDiario: number;
    sigmaPromedio: number;
    diaMayorVolatilidad: string;
    agenciasAltoRiesgo: number;
    coefAsimetria: number;
}

export interface DatosModeloResponseDTO {
    agencias: DatoAgenciaDTO[];
    distribucion: DistribucionBinDTO[];
    volatilidadSemanal: VolatilidadDiaDTO[];
    resumen: ResumenModeloDTO;
}

// ───────── 2-3. Parámetros globales ─────────

/** Cuerpo para guardar parámetros globales. */
export interface ParametrosGlobalesRequestDTO {
    b: number;
    i: number;
    Lbase: number;
    scale: number;
}

/** Respuesta de parámetros globales (incluye metadatos de auditoría). */
export interface ParametrosGlobalesDTO extends ParametrosGlobalesRequestDTO {
    parametroID?: number;
    actualizadoPor?: string;
    fechaActualizacion?: string;
}

// ───────── 4-5. Overrides por agencia ─────────

/** Override individual por agencia (null = usar global/base). */
export interface OverrideAgenciaDTO {
    agenciaID: number;
    sig2: number | null;
    L: number | null;
}

// ───────── Vista calculada en el FRONT (no es endpoint) ─────────
// El front calcula estos resultados con millerOrr.ts para las pestañas 3 y 4.
// Se envían al backend solo al persistir (ver GuardarCupos más abajo).

/** Saldo puntual por agencia. */
export interface SaldoAgenciaDTO {
    agenciaID: number;
    saldo: number;
}

export interface CalcularCuposRequestDTO {
    parametros: ParametrosGlobalesRequestDTO;
    overrides: OverrideAgenciaDTO[];
    saldos?: SaldoAgenciaDTO[];  // Si se omite, usa saldoActual
}

/** Cupo calculado por el backend para una agencia. */
export interface CupoAgenciaDTO {
    agenciaID: number;
    nombre: string;
    saldo: number;
    sig2: number;
    L: number;
    Z: number;
    H: number;
    spread: number;
    estado: EstadoRiesgo;
    accion: string;          // Acción recomendada (texto)
    distanciaLPct: number;   // % distancia del saldo respecto a L
    var95: number;           // VaR 95% (1 día)
    probDeficit: number;     // Probabilidad de déficit (%)
}

export interface TotalesCuposDTO {
    saldoTotal: number;
    zTotal: number;
    lTotal: number;
    hTotal: number;
    brecha: number;
    agenciasDeficit: number;
    eficiencia: number;      // Saldo/Z promedio (%)
}

export interface MovimientoRedistribucionDTO {
    tipo: 'transferir' | 'invertir';
    origenAgenciaID: number | null;   // null = origen externo (ej. Bóveda Central)
    destinoAgenciaID: number | null;  // null = destino externo (ej. Inversiones)
    origenNombre: string;             // Para display
    destinoNombre: string;            // Para display
    monto: number;
}

export interface ResumenRiesgoDTO {
    enRango: number;
    enRiesgo: number;
    deficitTotal: number;
    excedenteTotal: number;
    utilizacionPromedio: number;   // %
    var95Cooperativa: number;
}

export interface EscenarioEstresDTO {
    titulo: string;
    descripcion: string;
    shock: number;                 // Ej. -0.20
    agenciasDeficit: number;
    brechaLiquidez: number;
}

/** Vista completa calculada en el front (pestañas 3 y 4). */
export interface CalcularCuposResponseDTO {
    cupos: CupoAgenciaDTO[];
    totales: TotalesCuposDTO;
    redistribucion: MovimientoRedistribucionDTO[];
    resumenRiesgo: ResumenRiesgoDTO;
    pruebasEstres: EscenarioEstresDTO[];
}

// ───────── POST /GestionRiesgo/GuardarCupos (persistencia explícita) ─────────
// Único punto de guardado. Persiste la calibración completa en CupoEfectivo:
// parámetros → fila nivel institución; overrides + cupos → filas nivel agencia.

export interface GuardarCuposRequestDTO {
    fechaCorte?: string;
    parametros: ParametrosGlobalesRequestDTO;
    overrides: OverrideAgenciaDTO[];
    cupos: CupoAgenciaDTO[];  // L/Z/H/σ² calculados en el front
}

export interface GuardarCuposResponseDTO {
    guardado: boolean;
    calibracionID?: number;
    fechaCalibracion?: string;
    registrosAfectados?: number;
    mensaje?: string;
}
