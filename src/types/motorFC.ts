// Contrato de api/MotorFC: proyección en vivo del motor (motor_fc_py) sobre los cortes B11.
// Backend: Models/DTOs/MotorFCDTO.cs y Docs/ContratoMotorFC.md.

export type HorizonteMotor = "MENSUAL" | "TRIMESTRAL" | "ANUAL";
export type BaseRubros = "devengado" | "caja";
export type NivelConfianzaMotor = "Alta" | "Media" | "Baja";

/** Candidatos de la validación cruzada (core/proyeccion.py: MODELOS). */
export type ModeloMotor = "AutoETS" | "AutoARIMA" | "SeasonalNaive" | "MediaEstacional" | "MediaEstacional3";

export interface MotorFCProyeccionRequestDTO {
    /** Corte B11 "yyyy-MM-dd"; null = último corte. */
    fechaCorte?: string | null;
    horizonte: HorizonteMotor;
    /** null = la base configurada en el motor. */
    baseRubros?: BaseRubros | null;
    /** Solo usuarios de MotorFC:UsuariosReelegir; si no, la API responde 403. */
    reelegirModelo?: boolean;
}

export interface MotorFCCortesDTO {
    /** Fines de mes con balance cargado. Ej.: "2026-05-31T00:00:00". */
    cortes: string[];
    total: number;
    ultimo: string | null;
}

export interface MotorFCAgregadoDTO {
    punto: number;
    lo80: number;
    hi80: number;
    /** Semiamplitud del intervalo al 80%. */
    sigma: number;
    semiamplitud80: number | null;
    desvEst: number | null;
    /** Correlación entre horizontes con que el motor compone la banda. */
    rhoHorizontes: number | null;
}

export interface MotorFCRubroProyectadoDTO {
    rubro: string;
    tipo: "ENTRADA" | "SALIDA";
    cuentas: string;
    /** Modelo ganador de la validación cruzada. */
    modelo: ModeloMotor;
    nObs: number;
    /** MASE del ganador: < 1 se equivoca menos que repetir el último mes. */
    mase: number | null;
    smape: number | null;
    /** p-valor de Ljung-Box de los residuos. */
    lbP: number | null;
    confianza: NivelConfianzaMotor;
    confianzaMotivo: string;
    masePorModelo: Partial<Record<ModeloMotor, number | null>>;
    ultimoReal: number;
    /** Últimos 13 valores reales; el último es el del corte. */
    historia: number[];
    /** Agregado del horizonte pedido. */
    proyeccion: MotorFCAgregadoDTO;
    /** Senda mensual completa (12 meses), independiente del horizonte pedido. */
    senda: number[];
    sendaLo80: number[];
    sendaHi80: number[];
}

export interface MotorFCTotalesDTO {
    entradas: number;
    salidas: number;
    neto: number;
    /** Semiamplitudes al 80%. */
    sigmaEntradas: number;
    sigmaSalidas: number;
    sigmaNeto: number;
    nEntradas: number;
    nSalidas: number;
}

export interface MotorFCCorridaDTO {
    corridaId: string;
    entidadRuc: string | null;
    entidad: string | null;
    fechaCorte: string;
    /** Ej.: "junio 2026" o "junio 2026 a agosto 2026". */
    periodoProyectado: string;
    horizonte: HorizonteMotor;
    motorVersion: string;
    /** SHA-256 del insumo (saldos hasta el corte). */
    hashDataset: string;
    nCortes: number;
    ejecutadaEn: string;
    duracionSeg: number;
}

export interface MotorFCNoCalculableDTO {
    nombre: string;
    tipo: string;
    razon: string;
}

export interface MotorFCProyeccionDTO {
    corrida: MotorFCCorridaDTO;
    baseRubros: BaseRubros;
    /** Base caja: meses en que faltó la cuenta de ajuste, por rubro. */
    mesesSinAjuste: Record<string, number>;
    supuestosTesoreria: { nombre?: string; tipo?: string; cuentas?: string; razon?: string }[];
    /** 1 (historia suficiente) a 4 (no calibrada). */
    degradacion: { nivel: number; nota: string };
    totales: MotorFCTotalesDTO;
    saldoInicial: number | null;
    saldoFinalEstimado: number | null;
    rubros: MotorFCRubroProyectadoDTO[];
    noCalculables: MotorFCNoCalculableDTO[];
}

// ── Posición diaria (B13): api/MotorFC/ProyeccionDiaria ─────────────

/** Métodos del motor diario (core/seleccion_diaria.py: METODOS). */
export type MetodoDiario =
    | "auto" | "rw" | "deriva" | "ingenuo" | "calendario" | "ets" | "arima"
    | "arimax" | "theta" | "mstl" | "tbats" | "gbm" | "ensamble";

/** Rubros que no se pronostican: se cargan como operaciones de tesorería. */
export type RubroOperacion = "inversiones" | "oblig";

export interface MotorFCOperacionTesoreriaDTO {
    /** "yyyy-MM-dd": día operativo dentro del horizonte. */
    fecha: string;
    rubro: RubroOperacion;
    /** Positivo entra a caja, negativo sale. */
    monto: number;
    descripcion?: string | null;
}

export interface MotorFCProyeccionDiariaRequestDTO {
    /** Día B13 "yyyy-MM-dd"; null = el último cargado. */
    fechaCorte?: string | null;
    /** Clave del rubro → método; lo omitido usa la selección vigente. */
    metodos?: Record<string, MetodoDiario>;
    operaciones?: MotorFCOperacionTesoreriaDTO[];
    colchonLiquidez?: number | null;
    diasHistoria?: number;
    usarPactado?: boolean;
}

/** rapido: minutos; completo: más de media hora (también corre cada noche). personalizado = métodos a mano. */
export type ModoSeleccion = "rapido" | "completo" | "personalizado";

export interface MotorFCSeleccionDiariaRequestDTO {
    fechaCorte?: string | null;
    modo?: Exclude<ModoSeleccion, "personalizado">;
    metodos?: MetodoDiario[] | null;
    pasoDias?: number;
}

export type EstadoTrabajoSeleccion = "ninguna" | "en_curso" | "terminada" | "error" | "interrumpida";

export interface MotorFCSeleccionVigenteDTO {
    corte: string;
    modo: ModoSeleccion;
    generadaEn: string | null;
    nOrigenes: number;
    duracionSeg: number;
}

/** api/MotorFC/ProyeccionDiaria/Seleccion/Estado (y la respuesta de /Iniciar). */
export interface MotorFCEstadoSeleccionDTO {
    corte: string;
    estado: EstadoTrabajoSeleccion;
    modo: ModoSeleccion | null;
    /** Fechas de prueba evaluadas de `total`. */
    hechos: number;
    total: number;
    iniciadaEn: string | null;
    actualizadaEn: string | null;
    error: string | null;
    vigente: MotorFCSeleccionVigenteDTO | null;
    /** El usuario está en MotorFC:UsuariosReelegir. */
    puedeElegir: boolean;
}

export interface MotorFCTramoDTO {
    /** D1..D15, S1..S6, M1. */
    tramo: string;
    /** Día del horizonte (1 = primer día tras el corte). */
    desde: number;
    hasta: number;
    grupo: string;
}

export interface MotorFCRubroDiarioDTO {
    clave: string;
    nombre: string;
    tipo: "ENTRADA" | "SALIDA";
    cuentas: string;
    nota?: string | null;
    metodo: string;
    /** Solo con método auto: grupo de tramos → método elegido. */
    porGrupo?: Record<string, string> | null;
    lambda?: Record<string, number> | null;
    /** Solo con ensamble. */
    componentes?: string[] | null;
    pactado?: boolean | null;
    diario: number[];
    porTramo: number[];
}

export interface MotorFCColchonDTO {
    valor: number;
    diasPorDebajo: number;
    primerDiaPorDebajo: string | null;
    saldoMinimo: number;
    fechaSaldoMinimo: string;
}

/** Control del flujo neto operativo por grupo; viene tal cual del motor (snake_case). */
export interface ControlHorizonteDiario {
    n?: number;
    error_mediano?: number;
    error_p90?: number;
    wape_neto?: number;
    /** Mejora sobre «sin cambio»: > 0 el modelo aporta. */
    habilidad?: number;
}

export interface MotorFCProyeccionDiariaDTO {
    corte: string;
    saldoInicial: number;
    fechas: string[];
    /** 1 = día operativo, 0 = domingo o feriado. */
    opera: number[];
    tramos: MotorFCTramoDTO[];
    rubros: MotorFCRubroDiarioDTO[];
    neto: { diario: number[]; porTramo: number[] };
    saldo: { diario: number[]; cierreTramo: number[] };
    operacionesProgramadas: MotorFCOperacionTesoreriaDTO[];
    /** null hasta cargar D01/C02. */
    pactado: unknown | null;
    seleccion: {
        corte: string;
        nOrigenes: number;
        umbral: number;
        controles: Record<string, ControlHorizonteDiario> | null;
        /** null sin selección vigente. */
        modo?: ModoSeleccion | null;
        generadaEn?: string | null;
    };
    avisos: string[];
    colchon: MotorFCColchonDTO | null;
    historia: { fechas: string[]; saldo: number[] };
    corrida: {
        corridaId: string;
        entidadRuc: string | null;
        motorVersion: string;
        hashDataset: string;
        seleccionVigente: boolean;
        ejecutadaEn: string;
        duracionSeg: number;
    };
}

export interface MotorFCSeleccionDiariaDTO {
    corte: string;
    nOrigenes: number;
    metodosProbados: string[];
    /** "rubro|grupo" → método. */
    elegidos: Record<string, string>;
    lambdas: Record<string, number>;
    duracionSeg: number;
}
