// ════════════════════════════════════════════════════════════════
// Flujo de Caja Operativo Estadístico — contratos de datos
//
// Dos bloques:
//   1. DTOs crudos del controlador ProyeccionFCO del backend
//      (ver docs/ContratoProyeccionFCO.md).
//   2. Modelos de vista que consumen los componentes; el service
//      adapta los primeros a los segundos.
//
// La institución NO viaja en los DTOs: el backend la resuelve desde
// el token JWT (mismo criterio que el módulo de Gestión de Riesgo).
// ════════════════════════════════════════════════════════════════
import { ModeloMotor } from "./motorFC";

/** Naturaleza del rubro dentro del estado de flujo. */
export type TipoRubro = "E" | "S";

/** Horizonte de proyección: Mensual, Trimestral, Anual. */
export type Horizonte = "M" | "T" | "A";

/** Modelos candidatos evaluados por validación cruzada de origen móvil. */
export type ModeloNombre = ModeloMotor;

/** Semáforo de confianza derivado en el front a partir de MASE + Ljung-Box. */
export type NivelConfianza = "Alta" | "Media" | "Baja";

// ════════════════════════════════════════════════════════════════
// RESPUESTAS CRUDAS DE LA API — controlador ProyeccionFCO
//
// Reflejan tal cual lo que devuelve el backend (ver
// docs/ContratoProyeccionFCO.md). El service los adapta a los modelos
// de vista de más abajo, que son los que consumen los componentes.
// ════════════════════════════════════════════════════════════════

/** Envoltura `ResponseHandler`, común a los tres endpoints. */
export interface RespuestaApi<T> {
    success: boolean;
    message: string;
    data: T;
}

/** Metadatos de la corrida (escenario) que alimenta las tres vistas. */
export interface CorridaDTO {
    corridaID: number;
    /** Primer mes proyectado, en ISO. Ej.: "2026-05-31T00:00:00". */
    fechaProyeccion: string;
    /** Meses de senda guardados (1 / 3 / 12). */
    horizonte: number;
    /** Último corte contable usado. */
    fechaBaseHistoria: string;
    numCortesUsados: number;
    /** Saldo de la cuenta 11 al corte. */
    saldoInicial: number | null;
    tieneBacktest: boolean;
    /** Suficiencia de datos: 1 (amplia) … 4 (baja confianza). */
    degNivel: number | null;
    degNota: string | null;
    fechaGeneracion: string;
}

/** Un punto de la senda mensual proyectada. */
export interface SendaPuntoDTO {
    mesIndice: number;
    mesProyectado: string;
    proy: number;
    lo80: number | null;
    hi80: number | null;
    lo95: number | null;
    hi95: number | null;
}

/** Rubro de `GET /ProyeccionFCO/GetFlujo`. */
export interface FlujoRubroDTO {
    rubroID: number;
    nombre: string;
    tipo: TipoRubro;
    cuentas: string;
    modelo: ModeloNombre;
    ultimoReal: number | null;
    /** Últimos ~13 valores reales, para el sparkline. */
    hist: number[];
    senda: SendaPuntoDTO[];
}

export interface FlujoResponseDTO {
    corrida: CorridaDTO;
    rubros: FlujoRubroDTO[];
}

/** Rubro de `GET /ProyeccionFCO/GetDiagnostico`. */
export interface DiagnosticoApiRubroDTO {
    nombre: string;
    tipo: TipoRubro;
    nObs: number | null;
    maseEts: number | null;
    maseArima: number | null;
    maseNaive: number | null;
    modelo: ModeloNombre;
    mase: number | null;
    smape: number | null;
    /** p-valor de Ljung-Box. */
    lbP: number | null;
}

export interface DiagnosticoApiResponseDTO {
    corrida: CorridaDTO;
    rubros: DiagnosticoApiRubroDTO[];
}

/** Rubro de `GET /ProyeccionFCO/GetBacktesting`. */
export interface BacktestingApiRubroDTO {
    nombre: string;
    tipo: TipoRubro;
    modelo: ModeloNombre;
    mase: number | null;
    lbP: number | null;
    /** Proyección del mes objetivo (mes 1). */
    proy: number;
    lo80: number | null;
    hi80: number | null;
    lo95: number | null;
    hi95: number | null;
    /** Valor realizado; `null` si el mes aún no ha ocurrido. */
    real: number | null;
}

export interface BacktestingApiResponseDTO {
    corrida: CorridaDTO;
    rubros: BacktestingApiRubroDTO[];
}

// ════════════════════════════════════════════════════════════════
// MODELOS DE VISTA — lo que consumen los componentes
// ════════════════════════════════════════════════════════════════

export interface PeriodoProyeccionDTO {
    /** Período a proyectar en formato `YYYY-MM`. Ej.: "2026-06". */
    periodo: string;
    /** Etiqueta para mostrar en el Select. Ej.: "Junio 2026". */
    etiqueta: string;
    /** Fin de mes del período: es el parámetro `fecha` de los endpoints. Ej.: "2026-06-30". */
    fecha: string;
}

/** Proyección puntual con su intervalo de predicción al 80%. */
export interface IntervaloDTO {
    proyeccion: number;
    lo80: number;
    hi80: number;
}

export interface RubroProyeccionDTO {
    /** Nombre del rubro. Ej.: "Captación neta — ahorro a la vista". */
    rubro: string;
    tipo: TipoRubro;
    /** Cuentas contables de origen. Ej.: "2101", "53+55+56". */
    cuentas: string;
    /** Modelo ganador de la validación cruzada. */
    modelo: ModeloNombre;
    /** MASE del modelo ganador. null cuando no fue calculable. */
    mase: number | null;
    /**
     * p-valor de Ljung-Box del modelo ganador. `GetFlujo` no lo devuelve: el
     * service lo inyecta cruzando por nombre contra `GetDiagnostico`, porque
     * el semáforo de confianza de la tabla lo combina con el MASE.
     */
    ljungBoxP: number | null;
    /** Último valor efectivamente registrado. */
    ultimoReal: number;
    /** Serie histórica reciente (13 puntos) para el sparkline. */
    historico: number[];
    mensual: IntervaloDTO;
    trimestral: IntervaloDTO;
    anual: IntervaloDTO;
}

/** Rubro que la base de datos no permite calcular, con su justificación. */
export interface RubroNoCalculableDTO {
    rubro: string;
    tipo: TipoRubro;
    motivo: string;
}

/** Nivel de degradación declarado por restricción muestral. */
export interface DegradacionDTO {
    nivel: number;
    nota: string;
}

export interface ProyeccionResponseDTO {
    periodo: string;
    corte: string;
    nCortes: number;
    /** Fondos disponibles al corte. Base del KPI "Saldo inicial". */
    saldoInicial: number;
    /** Etiqueta del rango proyectado por horizonte. Ej.: { M: "junio 2026" }. */
    etiquetas: Record<Horizonte, string>;
    /** σ del flujo neto agregado por horizonte (intervalo al 80%). */
    sigmaNeto: Record<Horizonte, number>;
    degradacion: DegradacionDTO;
    tieneBacktest: boolean;
    rubros: RubroProyeccionDTO[];
    rubrosNoCalculables: RubroNoCalculableDTO[];
}

export interface SendaRubroDTO {
    rubro: string;
    tipo: TipoRubro;
    /** Proyección mes a mes. */
    senda: number[];
    /** Límite inferior del intervalo al 80%, mes a mes. */
    sendaLo: number[];
    /** Límite superior del intervalo al 80%, mes a mes. */
    sendaHi: number[];
}

export interface SendaResponseDTO {
    periodo: string;
    /** Etiquetas de los meses proyectados. Ej.: ["Jun", "Jul", …]. */
    meses: string[];
    rubros: SendaRubroDTO[];
}

export interface BacktestingRubroDTO {
    rubro: string;
    /** Valor efectivamente registrado en el cierre del período. */
    real: number;
}

export interface BacktestingResponseDTO {
    periodo: string;
    corte: string;
    rubros: BacktestingRubroDTO[];
}

export interface DiagnosticoRubroDTO {
    rubro: string;
    tipo: TipoRubro;
    cuentas: string;
    /** Observaciones usadas para ajustar el modelo. */
    nObs: number;
    /** MASE de cada candidato; null cuando no fue calculable. */
    maseAutoETS: number | null;
    maseAutoARIMA: number | null;
    maseSeasonalNaive: number | null;
    modeloGanador: ModeloNombre;
    /** MASE del ganador. */
    mase: number | null;
    smape: number | null;
    /** p-valor de Ljung-Box sobre los residuos. < 0,05 indica estructura remanente. */
    ljungBoxP: number | null;
}

export interface DiagnosticoResponseDTO {
    periodo: string;
    nCortes: number;
    degradacion: DegradacionDTO;
    rubros: DiagnosticoRubroDTO[];
}

// ════════════════════════════════════════════════════════════════
// Modelos de vista (se calculan en el front, no viajan por la API)
// ════════════════════════════════════════════════════════════════

/** Resultado del semáforo de confianza de un rubro. */
export interface ConfianzaVM {
    nivel: NivelConfianza;
    color: string;
    detalle: string;
}

/** Senda agregada de todos los rubros con su banda compuesta en varianza. */
export interface SendaAgregadaVM {
    senda: number[];
    lo: number[];
    hi: number[];
    meses: string[];
}

/** Contraste proyectado vs. real de un rubro. */
export interface BacktestRubroVM {
    rubro: string;
    tipo: TipoRubro;
    modelo: ModeloNombre;
    confianza: ConfianzaVM;
    proyeccion: number;
    real: number;
    /** real − proyección. */
    error: number;
    /** σ implícita en el intervalo al 80%. */
    sigma: number;
    /** Desviación normalizada: error / σ. */
    z: number;
    /** true si el real cayó dentro del intervalo al 80%. */
    dentro: boolean;
    /** |error|, para el ranking de contribución. */
    abs: number;
    /** % que este rubro aporta al error absoluto acumulado. */
    pct: number;
}

/** Resumen completo del backtesting del período. */
export interface BacktestVM {
    rubros: BacktestRubroVM[];
    /** Mismos rubros ordenados por |error| descendente. */
    orden: BacktestRubroVM[];
    netoProyectado: number;
    netoReal: number;
    errorNeto: number;
    /** Suma de entradas y salidas reales (denominador del error relativo). */
    bruto: number;
    totalAbs: number;
    entradasProyectado: number;
    entradasReal: number;
    salidasProyectado: number;
    salidasReal: number;
    /** Cuántos rubros cayeron dentro de su intervalo al 80%. */
    dentro: number;
    n: number;
    /** Promedio de |z| — calibrado sería ≈ 0,80. */
    zAbsPromedio: number;
    /** totalAbs / |errorNeto|: cuánto se cancelaron los errores entre sí. */
    factorCompensacion: number;
    /** Rubros cuyo signo proyectado coincidió con el real. */
    signoAcertado: number;
}
