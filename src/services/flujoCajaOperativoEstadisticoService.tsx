import {
    BacktestingApiResponseDTO,
    BacktestingResponseDTO,
    CorridaDTO,
    DegradacionDTO,
    DiagnosticoApiResponseDTO,
    DiagnosticoResponseDTO,
    FlujoResponseDTO,
    FlujoRubroDTO,
    Horizonte,
    IntervaloDTO,
    PeriodoProyeccionDTO,
    ProyeccionResponseDTO,
    RubroNoCalculableDTO,
    RubroProyeccionDTO,
    SendaPuntoDTO,
    SendaResponseDTO,
    TipoRubro,
} from "../types/flujoCajaOperativoEstadistico";
import { RoutesConfig } from "../types/routesConfig";
import api from "../interceptors/authInterceptor";
import { MotorFCProyeccionDTO, MotorFCRubroProyectadoDTO } from "../types/motorFC";
import { getCortesMotor as getCortesApiMotor, getProyeccionMotor as getProyeccionApiMotor } from "./motorFCService";
import { capitalizar } from "../modulos/reportes/flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import { BACKTESTING_RESPALDO, DIAGNOSTICO_RESPALDO, FLUJO_RESPALDO } from "./mocks/proyeccionFCOMock";

var API_URL = "";

const initializeFlujoCajaOperativoEstadisticoService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log("Flujo Caja Operativo Estadistico Service inicializado: ", API_URL);
};

// ════════════════════════════════════════════════════════════════
// LLAMADAS A LA API — controlador ProyeccionFCO
// Ver docs/ContratoProyeccionFCO.md.
//
// Las tres vistas se sirven de una misma corrida, por eso siempre se
// pide `horizonte=12`: el selector Mensual/Trimestral/Anual rebana la
// senda que ya vino y no vuelve a llamar al backend.
// ════════════════════════════════════════════════════════════════

/** Horizonte por defecto: una corrida de 12 meses alimenta las tres pestañas. */
const HORIZONTE_POR_DEFECTO = 12;

/**
 * Períodos de las corridas de respaldo (ProyeccionFCO y datos de demostración).
 * Solo se usan si el motor no responde; con el motor, `getPeriodos` los
 * deriva de sus cortes. `fecha` es el fin de mes del período.
 */
const PERIODOS_DISPONIBLES: PeriodoProyeccionDTO[] = [
    { periodo: "2026-05", etiqueta: "Mayo 2026", fecha: "2026-05-31" },
    { periodo: "2026-06", etiqueta: "Junio 2026", fecha: "2026-06-30" },
];

/**
 * Rubros que la base no permite estimar.
 *
 * PENDIENTE BACKEND: tampoco vienen en la API; se mantienen aquí para no
 * perder la explicación que la pantalla le da al usuario.
 */
const RUBROS_NO_CALCULABLES: RubroNoCalculableDTO[] = [
    {
        rubro: "Préstamos de instituciones financieras",
        tipo: "E",
        motivo: "Requiere carga manual del usuario: la base no distingue desembolsos nuevos de renovaciones.",
    },
    {
        rubro: "Recuperación de cuentas por cobrar",
        tipo: "E",
        motivo: "La raíz contable 16 no está cargada en la base. Sin ella no hay serie que modelar.",
    },
    {
        rubro: "Retiros brutos de ahorro y plazo",
        tipo: "S",
        motivo: "Los balances solo revelan la variación neta. Separar depósitos de retiros exige datos transaccionales (estructura D01).",
    },
    {
        rubro: "Castigos de cartera",
        tipo: "S",
        motivo: "Reducen la cartera sin generar flujo, por lo que el cálculo de desembolsos los lee como desembolso negativo. La base no aísla la cuenta.",
    },
];

/**
 * Períodos proyectables: el mes siguiente a cada corte B11 cargado.
 * Si el motor no responde se usa la lista declarada arriba.
 */
const getPeriodos = async (): Promise<PeriodoProyeccionDTO[]> => {
    try {
        const cortes = await getCortesMotor();
        if (!cortes.length) return PERIODOS_DISPONIBLES;
        return cortes.map((corte) => {
            const fecha = finDeMes(corte, 1);
            return { periodo: fecha.slice(0, 7), etiqueta: capitalizar(etiquetaMes(fecha)), fecha };
        });
    } catch (error) {
        console.error("GetCortes del motor no disponible, usando los períodos declarados:", error);
        return PERIODOS_DISPONIBLES;
    }
};

/**
 * Respaldo del período pedido. Se exige coincidencia exacta de fecha: servir
 * la corrida de otro mes sería peor que no mostrar nada.
 */
const respaldoDe = <T,>(mapa: Record<string, T>, fecha: string): T | null => mapa[fecha] ?? null;

/**
 * Opciones comunes de las tres peticiones.
 *
 * `omitirRedireccion500` evita que el interceptor saque al usuario a /500 si
 * la API no responde: este módulo maneja la caída por su cuenta cayendo a los
 * datos de respaldo.
 */
const opciones = (fecha: string, horizonte: number) => ({
    params: { fecha, horizonte },
    omitirRedireccion500: true,
});

/**
 * 1. Senda mensual proyectada por rubro, con intervalos e historia reciente.
 * GET /ProyeccionFCO/GetFlujo
 */
const getFlujo = async (fecha: string, horizonte = HORIZONTE_POR_DEFECTO): Promise<FlujoResponseDTO> => {
    try {
        const response = await api.get(`${API_URL}/ProyeccionFCO/GetFlujo`, opciones(fecha, horizonte));
        console.log("getFlujo AQUI:", response.data);
        return response.data?.data ?? response.data;
    } catch (error) {
        const respaldo = respaldoDe(FLUJO_RESPALDO, fecha);
        if (!respaldo) {
            console.error("Error al obtener el flujo proyectado:", error);
            throw error;
        }
        console.error("GetFlujo no disponible, usando datos de respaldo:", error);
        return respaldo;
    }
};

/**
 * 2. Métricas de selección de modelo por rubro (MASE de cada candidato,
 * ganador, sMAPE, Ljung-Box).
 * GET /ProyeccionFCO/GetDiagnostico
 */
const getDiagnostico = async (
    fecha: string,
    horizonte = HORIZONTE_POR_DEFECTO
): Promise<DiagnosticoApiResponseDTO | null> => {
    try {
        const response = await api.get(`${API_URL}/ProyeccionFCO/GetDiagnostico`, opciones(fecha, horizonte));
        return response.data?.data ?? response.data;
    } catch (error) {
        console.error("GetDiagnostico no disponible, usando datos de respaldo:", error);
        return respaldoDe(DIAGNOSTICO_RESPALDO, fecha);
    }
};

/**
 * 3. Proyección del mes objetivo contra el valor efectivamente registrado.
 * GET /ProyeccionFCO/GetBacktesting
 */
const getBacktesting = async (
    fecha: string,
    horizonte = HORIZONTE_POR_DEFECTO
): Promise<BacktestingApiResponseDTO | null> => {
    try {
        const response = await api.get(`${API_URL}/ProyeccionFCO/GetBacktesting`, opciones(fecha, horizonte));
        return response.data?.data ?? response.data;
    } catch (error) {
        console.error("GetBacktesting no disponible, usando datos de respaldo:", error);
        return respaldoDe(BACKTESTING_RESPALDO, fecha);
    }
};

// ════════════════════════════════════════════════════════════════
// ADAPTADORES API → MODELOS DE VISTA
//
// La API entrega la senda mensual cruda; los agregados Mensual /
// Trimestral / Anual, las etiquetas y la sigma del neto se derivan aquí
// con las fórmulas del contrato (§2), para que los componentes no tengan
// que conocer la forma del backend.
// ════════════════════════════════════════════════════════════════

const MESES_POR_HORIZONTE: Record<Horizonte, number> = { M: 1, T: 3, A: 12 };

const MESES_LARGOS = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** Índice de mes (0-11) leído del texto ISO, sin depender de la zona horaria. */
const mesDe = (iso: string) => Number(iso.slice(5, 7)) - 1;
const anioDe = (iso: string) => Number(iso.slice(0, 4));

/** "2026-05-31T00:00:00" → "mayo 2026". */
const etiquetaMes = (iso: string) => `${MESES_LARGOS[mesDe(iso)]} ${anioDe(iso)}`;

/** Solo la fecha, sin la hora: "2026-04-30T00:00:00" → "2026-04-30". */
const soloFecha = (iso: string) => (iso || "").slice(0, 10);

/** Semiancho del intervalo al 80% de un punto de la senda. */
const semiancho = (p: SendaPuntoDTO) => ((p.hi80 ?? p.proy) - (p.lo80 ?? p.proy)) / 2;

/**
 * Agrega los primeros `k` meses de una senda: suma las proyecciones y
 * compone la incertidumbre **en cuadratura** (no linealmente), suponiendo
 * errores independientes entre meses.
 */
const agregarSenda = (senda: SendaPuntoDTO[], k: number): IntervaloDTO => {
    const tramo = senda.slice(0, Math.min(k, senda.length));
    const proyeccion = tramo.reduce((a, p) => a + p.proy, 0);
    const sigma = Math.sqrt(tramo.reduce((a, p) => a + Math.pow(semiancho(p), 2), 0));
    return { proyeccion, lo80: proyeccion - sigma, hi80: proyeccion + sigma };
};

/** Sigma del agregado de varios rubros para un horizonte, también en cuadratura. */
const sigmaDeRubros = (rubros: FlujoRubroDTO[], k: number): number =>
    Math.sqrt(
        rubros.reduce((a, r) => {
            const v = agregarSenda(r.senda, k);
            return a + Math.pow((v.hi80 - v.lo80) / 2, 2);
        }, 0)
    );

const degradacionDe = (corrida: CorridaDTO): DegradacionDTO => ({
    nivel: corrida.degNivel ?? 0,
    nota: corrida.degNota ?? "",
});

/** Etiqueta del rango proyectado: "mayo 2026" / "mayo 2026 a julio 2026". */
const etiquetaHorizonte = (senda: SendaPuntoDTO[], k: number): string => {
    if (!senda.length) return "";
    const inicio = etiquetaMes(senda[0].mesProyectado);
    const ultimo = senda[Math.min(k, senda.length) - 1];
    return k <= 1 || !ultimo ? inicio : `${inicio} a ${etiquetaMes(ultimo.mesProyectado)}`;
};

/**
 * Adapta `GetFlujo` al modelo que consume la pantalla.
 *
 * `GetFlujo` no devuelve `mase` ni `lbP`; si se le pasa la respuesta de
 * `GetDiagnostico` se inyectan cruzando por nombre de rubro, que es lo que
 * alimenta las columnas MASE y Confianza de la tabla.
 */
const mapearProyeccion = (
    flujo: FlujoResponseDTO,
    diagnostico?: DiagnosticoApiResponseDTO | null
): ProyeccionResponseDTO => {
    const { corrida, rubros } = flujo;
    const metricas = new Map((diagnostico?.rubros ?? []).map((r) => [r.nombre, r]));
    const sendaReferencia = rubros[0]?.senda ?? [];

    const rubrosVista: RubroProyeccionDTO[] = rubros.map((r) => {
        const m = metricas.get(r.nombre);
        return {
            rubro: r.nombre,
            tipo: r.tipo,
            cuentas: r.cuentas,
            modelo: r.modelo,
            mase: m?.mase ?? null,
            ljungBoxP: m?.lbP ?? null,
            ultimoReal: r.ultimoReal ?? 0,
            historico: r.hist ?? [],
            mensual: agregarSenda(r.senda, MESES_POR_HORIZONTE.M),
            trimestral: agregarSenda(r.senda, MESES_POR_HORIZONTE.T),
            anual: agregarSenda(r.senda, MESES_POR_HORIZONTE.A),
        };
    });

    return {
        periodo: soloFecha(corrida.fechaProyeccion).slice(0, 7),
        corte: soloFecha(corrida.fechaBaseHistoria),
        nCortes: corrida.numCortesUsados,
        saldoInicial: corrida.saldoInicial ?? 0,
        etiquetas: {
            M: etiquetaHorizonte(sendaReferencia, MESES_POR_HORIZONTE.M),
            T: etiquetaHorizonte(sendaReferencia, MESES_POR_HORIZONTE.T),
            A: etiquetaHorizonte(sendaReferencia, MESES_POR_HORIZONTE.A),
        },
        sigmaNeto: {
            M: sigmaDeRubros(rubros, MESES_POR_HORIZONTE.M),
            T: sigmaDeRubros(rubros, MESES_POR_HORIZONTE.T),
            A: sigmaDeRubros(rubros, MESES_POR_HORIZONTE.A),
        },
        degradacion: degradacionDe(corrida),
        tieneBacktest: corrida.tieneBacktest,
        rubros: rubrosVista,
        rubrosNoCalculables: RUBROS_NO_CALCULABLES,
    };
};

/** La senda del gráfico de abanico sale de la misma respuesta de `GetFlujo`. */
const mapearSenda = (flujo: FlujoResponseDTO): SendaResponseDTO => {
    const sendaReferencia = flujo.rubros[0]?.senda ?? [];
    return {
        periodo: soloFecha(flujo.corrida.fechaProyeccion).slice(0, 7),
        meses: sendaReferencia.map((p) => MESES_CORTOS[mesDe(p.mesProyectado)]),
        rubros: flujo.rubros.map((r) => ({
            rubro: r.nombre,
            tipo: r.tipo,
            senda: r.senda.map((p) => p.proy),
            sendaLo: r.senda.map((p) => p.lo80 ?? p.proy),
            sendaHi: r.senda.map((p) => p.hi80 ?? p.proy),
        })),
    };
};

/**
 * Adapta `GetDiagnostico`. Las cuentas contables no vienen en ese endpoint,
 * así que se toman de `GetFlujo` cruzando por nombre de rubro.
 */
const mapearDiagnostico = (
    diagnostico: DiagnosticoApiResponseDTO,
    flujo?: FlujoResponseDTO | null
): DiagnosticoResponseDTO => {
    const cuentasPorRubro = new Map((flujo?.rubros ?? []).map((r) => [r.nombre, r.cuentas]));

    return {
        periodo: soloFecha(diagnostico.corrida.fechaProyeccion).slice(0, 7),
        nCortes: diagnostico.corrida.numCortesUsados,
        degradacion: degradacionDe(diagnostico.corrida),
        rubros: diagnostico.rubros.map((r) => ({
            rubro: r.nombre,
            tipo: r.tipo,
            cuentas: cuentasPorRubro.get(r.nombre) ?? "",
            nObs: r.nObs ?? 0,
            maseAutoETS: r.maseEts,
            maseAutoARIMA: r.maseArima,
            maseSeasonalNaive: r.maseNaive,
            modeloGanador: r.modelo,
            mase: r.mase,
            smape: r.smape,
            ljungBoxP: r.lbP,
        })),
    };
};

/**
 * Adapta `GetBacktesting`. Los rubros sin cierre cargado (`real` nulo) se
 * descartan; si no queda ninguno se devuelve `null` y la pestaña muestra su
 * estado de "backtesting no disponible".
 */
const mapearBacktesting = (backtesting?: BacktestingApiResponseDTO | null): BacktestingResponseDTO | null => {
    if (!backtesting) return null;

    const rubros = backtesting.rubros
        .filter((r) => r.real !== null && r.real !== undefined)
        .map((r) => ({ rubro: r.nombre, real: r.real as number }));

    if (!rubros.length) return null;

    return {
        periodo: soloFecha(backtesting.corrida.fechaProyeccion).slice(0, 7),
        corte: soloFecha(backtesting.corrida.fechaBaseHistoria),
        rubros,
    };
};

// ════════════════════════════════════════════════════════════════
// MOTOR DE PROYECCIÓN — controlador MotorFC (fuente principal)
//
// El motor proyecta en vivo desde un corte B11: el período a proyectar
// es el mes siguiente al corte. Una sola corrida trae la senda de 12
// meses, de la que salen las tres vistas. El valor real del backtesting
// sale de la historia de la corrida del último corte.
// Ver Docs/ContratoMotorFC.md del backend.
// ════════════════════════════════════════════════════════════════

/** Cuantil 0,90 de la normal, el mismo del motor (core/proyeccion.py). */
const Z80 = 1.2815515655446004;

/** Fin del mes desplazado `meses` desde una fecha ISO, sin pasar por la zona horaria. */
const finDeMes = (iso: string, meses: number): string =>
    new Date(Date.UTC(anioDe(iso), mesDe(iso) + meses + 1, 0)).toISOString().slice(0, 10);

const getCortesMotor = async (): Promise<string[]> => ((await getCortesApiMotor())?.cortes ?? []).map(soloFecha);

const getProyeccionMotor = (fechaCorte: string): Promise<MotorFCProyeccionDTO> =>
    getProyeccionApiMotor({ fechaCorte, horizonte: "ANUAL", reelegirModelo: false });

const tipoMotor = (tipo: string): TipoRubro => (tipo === "ENTRADA" ? "E" : "S");

/**
 * Suma de los primeros `k` meses de la senda con la fórmula del motor
 * (ResultadoRubro.agregado): la incertidumbre se compone con la correlación
 * entre horizontes `rho` que declara la corrida, no en cuadratura.
 */
const agregarMotor = (r: MotorFCRubroProyectadoDTO, k: number): IntervaloDTO => {
    const n = Math.min(k, r.senda.length);
    const rho = r.proyeccion.rhoHorizontes ?? 1;
    let proyeccion = 0;
    let sumaSd = 0;
    let sumaVar = 0;
    for (let i = 0; i < n; i++) {
        const sd = (r.sendaHi80[i] - r.sendaLo80[i]) / 2 / Z80;
        proyeccion += r.senda[i];
        sumaSd += sd;
        sumaVar += sd * sd;
    }
    const semi = Z80 * Math.sqrt(Math.max((1 - rho) * sumaVar + rho * sumaSd * sumaSd, 0));
    return { proyeccion, lo80: proyeccion - semi, hi80: proyeccion + semi };
};

/** Semiancho del agregado de varios rubros: independencia entre rubros, como `consolidar` del motor. */
const sigmaRubrosMotor = (rubros: RubroProyeccionDTO[], h: Horizonte): number =>
    Math.sqrt(
        rubros.reduce((a, r) => {
            const v = h === "M" ? r.mensual : h === "T" ? r.trimestral : r.anual;
            return a + Math.pow((v.hi80 - v.lo80) / 2, 2);
        }, 0)
    );

const mapearMotor = (
    p: MotorFCProyeccionDTO,
    reales: Map<string, number> | null
): Omit<ReporteProyeccionVM, "esRespaldo" | "diagnosticoEsRespaldo" | "backtestingEsRespaldo"> => {
    const corte = soloFecha(p.corrida.fechaCorte);
    const periodo = finDeMes(corte, 1).slice(0, 7);
    const meses = p.rubros[0]?.senda.length ?? 0;
    const etiqueta = (k: number) => {
        const inicio = etiquetaMes(finDeMes(corte, 1));
        const n = Math.min(k, meses);
        return n <= 1 ? inicio : `${inicio} a ${etiquetaMes(finDeMes(corte, n))}`;
    };

    const rubros: RubroProyeccionDTO[] = p.rubros.map((r) => ({
        rubro: r.rubro,
        tipo: tipoMotor(r.tipo),
        cuentas: r.cuentas,
        modelo: r.modelo,
        mase: r.mase,
        ljungBoxP: r.lbP,
        ultimoReal: r.ultimoReal,
        historico: r.historia,
        mensual: agregarMotor(r, MESES_POR_HORIZONTE.M),
        trimestral: agregarMotor(r, MESES_POR_HORIZONTE.T),
        anual: agregarMotor(r, MESES_POR_HORIZONTE.A),
    }));

    const realesRubros = reales ? rubros.filter((r) => reales.has(r.rubro)) : [];

    return {
        proyeccion: {
            periodo,
            corte,
            nCortes: p.corrida.nCortes,
            saldoInicial: p.saldoInicial ?? 0,
            etiquetas: { M: etiqueta(MESES_POR_HORIZONTE.M), T: etiqueta(MESES_POR_HORIZONTE.T), A: etiqueta(MESES_POR_HORIZONTE.A) },
            sigmaNeto: {
                M: sigmaRubrosMotor(rubros, "M"),
                T: sigmaRubrosMotor(rubros, "T"),
                A: sigmaRubrosMotor(rubros, "A"),
            },
            degradacion: p.degradacion,
            tieneBacktest: realesRubros.length > 0,
            rubros,
            rubrosNoCalculables: p.noCalculables.map((n) => ({ rubro: n.nombre, tipo: tipoMotor(n.tipo), motivo: n.razon })),
        },
        senda: {
            periodo,
            meses: Array.from({ length: meses }, (_, i) => MESES_CORTOS[mesDe(finDeMes(corte, i + 1))]),
            rubros: p.rubros.map((r) => ({
                rubro: r.rubro,
                tipo: tipoMotor(r.tipo),
                senda: r.senda,
                sendaLo: r.sendaLo80,
                sendaHi: r.sendaHi80,
            })),
        },
        diagnostico: {
            periodo,
            nCortes: p.corrida.nCortes,
            degradacion: p.degradacion,
            rubros: p.rubros.map((r) => ({
                rubro: r.rubro,
                tipo: tipoMotor(r.tipo),
                cuentas: r.cuentas,
                nObs: r.nObs,
                maseAutoETS: r.masePorModelo.AutoETS ?? null,
                maseAutoARIMA: r.masePorModelo.AutoARIMA ?? null,
                maseSeasonalNaive: r.masePorModelo.SeasonalNaive ?? null,
                modeloGanador: r.modelo,
                mase: r.mase,
                smape: r.smape,
                ljungBoxP: r.lbP,
            })),
        },
        backtesting: realesRubros.length
            ? { periodo, corte, rubros: realesRubros.map((r) => ({ rubro: r.rubro, real: reales!.get(r.rubro) as number })) }
            : null,
    };
};

/**
 * Valor registrado de cada rubro en el período `fecha` (fin de mes), leído de
 * la historia de la corrida del último corte. null si el mes aún no tiene
 * balance o quedó fuera de la historia que devuelve el motor.
 */
const realesDelPeriodo = (fecha: string, cortes: string[], ultima: MotorFCProyeccionDTO): Map<string, number> | null => {
    const distancia = cortes.length - 1 - cortes.indexOf(fecha);
    const reales = new Map<string, number>();
    ultima.rubros.forEach((r) => {
        const valor = r.historia[r.historia.length - 1 - distancia];
        if (valor !== undefined && valor !== null) reales.set(r.rubro, valor);
    });
    return reales.size ? reales : null;
};

/**
 * Corrida del motor para el período `fecha` (fin del mes a proyectar). Si ese
 * mes ya tiene balance, se pide además la corrida del último corte para
 * obtener el valor real del backtesting.
 */
const getReporteMotor = async (fecha: string): Promise<ReporteProyeccionVM> => {
    const cortes = await getCortesMotor();
    const corte = finDeMes(fecha, -1);
    if (!cortes.includes(corte)) {
        throw new Error(`No hay balance B11 al ${corte}, que es el corte necesario para proyectar ${etiquetaMes(fecha)}.`);
    }
    const ultimo = cortes[cortes.length - 1];
    const conReal = cortes.includes(fecha);

    const [proyeccion, ultima] = await Promise.all([
        getProyeccionMotor(corte),
        conReal ? getProyeccionMotor(ultimo) : Promise.resolve(null),
    ]);

    return {
        ...mapearMotor(proyeccion, ultima ? realesDelPeriodo(fecha, cortes, ultima) : null),
        esRespaldo: false,
        diagnosticoEsRespaldo: false,
        backtestingEsRespaldo: false,
    };
};

/** Lo que la pantalla necesita para pintar las tres pestañas. */
export interface ReporteProyeccionVM {
    proyeccion: ProyeccionResponseDTO;
    senda: SendaResponseDTO;
    diagnostico: DiagnosticoResponseDTO | null;
    backtesting: BacktestingResponseDTO | null;
    /** true cuando la API no respondió y se están mostrando datos de respaldo. */
    esRespaldo: boolean;
    /** Respaldo parcial: GetFlujo respondió pero el diagnóstico o el backtesting no. */
    diagnosticoEsRespaldo: boolean;
    backtestingEsRespaldo: boolean;
}

/**
 * Carga la corrida completa de un período.
 *
 * Si la API no responde se cae a los datos de respaldo, que tienen la misma
 * forma y pasan por los mismos adaptadores. Se avisa con `esRespaldo` para que
 * la pantalla lo indique y esas cifras no se confundan con las reales.
 */
const getReporteProyeccionFCO = async (
    fecha: string,
    horizonte = HORIZONTE_POR_DEFECTO
): Promise<ReporteProyeccionVM> => {
    const [flujo, diagnostico, backtesting] = await Promise.all([
        getFlujo(fecha, horizonte),
        getDiagnostico(fecha, horizonte),
        getBacktesting(fecha, horizonte),
    ]);

    // El respaldo devuelve el objeto del mock tal cual, así que basta comparar
    // la referencia para saber si la respuesta vino de la API o del archivo.
    const esRespaldo = flujo === respaldoDe(FLUJO_RESPALDO, fecha);
    const diagnosticoEsRespaldo = diagnostico !== null && diagnostico === respaldoDe(DIAGNOSTICO_RESPALDO, fecha);
    const backtestingEsRespaldo = backtesting !== null && backtesting === respaldoDe(BACKTESTING_RESPALDO, fecha);

    return {
        proyeccion: mapearProyeccion(flujo, diagnostico),
        senda: mapearSenda(flujo),
        diagnostico: diagnostico ? mapearDiagnostico(diagnostico, flujo) : null,
        backtesting: mapearBacktesting(backtesting),
        esRespaldo,
        diagnosticoEsRespaldo,
        backtestingEsRespaldo,
    };
};

/**
 * Carga la corrida del período desde el motor. Si el motor no responde se usa
 * ProyeccionFCO (corridas precalculadas), que a su vez cae a los datos de
 * respaldo; si eso tampoco tiene el período, se propaga el error del motor.
 */
const getReporteProyeccion = async (
    fecha: string,
    horizonte = HORIZONTE_POR_DEFECTO
): Promise<ReporteProyeccionVM> => {
    try {
        return await getReporteMotor(fecha);
    } catch (errorMotor) {
        console.error("Motor de proyección no disponible, probando ProyeccionFCO:", errorMotor);
        try {
            return await getReporteProyeccionFCO(fecha, horizonte);
        } catch {
            throw errorMotor;
        }
    }
};

export {
    initializeFlujoCajaOperativoEstadisticoService,
    getPeriodos,
    getFlujo,
    getDiagnostico,
    getBacktesting,
    getReporteProyeccion,
    mapearProyeccion,
    mapearSenda,
    mapearDiagnostico,
    mapearBacktesting,
};
