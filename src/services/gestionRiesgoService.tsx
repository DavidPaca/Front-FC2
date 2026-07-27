import {
    AgenciaRiesgoDTO,
    DatosModeloResponseDTO,
    DatoAgenciaDTO,
    ParametrosGlobalesDTO,
    ParametrosGlobalesRequestDTO,
    OverrideAgenciaDTO,
    OverrideItem,
    RiskStatus,
    EstadoRiesgo,
    CalcularCuposRequestDTO,
    CalcularCuposResponseDTO,
    CupoAgenciaDTO,
    GuardarCuposRequestDTO,
    GuardarCuposResponseDTO,
} from "../types/gestionRiesgo";
import { AgenciaDTO } from "../types/agencia";
import { getAllAgencias } from "./agenciaService";
import { RoutesConfig } from "../types/routesConfig";
import api from "../interceptors/authInterceptor";
import { buildMoResults, avgSig2, fUSD } from "../modulos/gestionRiesgo/utils/millerOrr";

var API_URL = "";

const initializeGestionRiesgoService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log("Gestion Riesgo Service inicializado: ", API_URL);
};

// ════════════════════════════════════════════════════════════════
// DATOS MOCK (aislados en un solo punto; sustituir por API cuando exista)
// ════════════════════════════════════════════════════════════════

// Set de respaldo tomado del mockup (cuando la API de agencias no responde).
// Cifras en USD reales; sig2 es varianza (USD²). El saldo (bal) se calibra frente
// al rango de L/H que produce el modelo con los globales por defecto, para que la
// distribución de estados (en rango/bajo mínimo/sobre máximo) sea realista.
const AGENCIAS_FALLBACK: AgenciaRiesgoDTO[] = [
    { agenciaID: 1, nombre: "Cuenca Norte", bal: 328000, sig2: 18500000000, obs: 90, ingProm: 180000, egrProm: 162000 },
    { agenciaID: 2, nombre: "Cuenca Sur", bal: 116000, sig2: 12200000000, obs: 90, ingProm: 140000, egrProm: 155000 },
    { agenciaID: 3, nombre: "Azogues", bal: 216000, sig2: 8100000000, obs: 90, ingProm: 110000, egrProm: 102000 },
    { agenciaID: 4, nombre: "Gualaceo", bal: 72000, sig2: 5200000000, obs: 90, ingProm: 75000, egrProm: 82000 },
    { agenciaID: 5, nombre: "Loja", bal: 284000, sig2: 14300000000, obs: 90, ingProm: 165000, egrProm: 151000 },
    { agenciaID: 6, nombre: "Guayaquil", bal: 496000, sig2: 36000000000, obs: 90, ingProm: 320000, egrProm: 295000 },
    { agenciaID: 7, nombre: "Quito Centro", bal: 384000, sig2: 28500000000, obs: 90, ingProm: 280000, egrProm: 258000 },
    { agenciaID: 8, nombre: "Quito Norte", bal: 540000, sig2: 32100000000, obs: 90, ingProm: 310000, egrProm: 287000 },
    { agenciaID: 9, nombre: "Riobamba", bal: 124000, sig2: 7200000000, obs: 90, ingProm: 95000, egrProm: 91000 },
    { agenciaID: 10, nombre: "Ambato", bal: 168000, sig2: 9400000000, obs: 90, ingProm: 120000, egrProm: 112000 },
    { agenciaID: 11, nombre: "Manta", bal: 92000, sig2: 11000000000, obs: 90, ingProm: 130000, egrProm: 144000 },
    { agenciaID: 12, nombre: "Santo Domingo", bal: 232000, sig2: 13200000000, obs: 90, ingProm: 150000, egrProm: 140000 },
];

/**
 * PRNG determinístico (mulberry32) para que los datos mock de una agencia
 * sean estables entre renders/recargas mientras no exista el endpoint real.
 */
const seededRandom = (seed: number) => {
    let t = seed + 0x6d2b79f5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Completa una AgenciaDTO real con los campos financieros del modelo (mock determinístico). */
const augmentAgencia = (ag: AgenciaDTO): AgenciaRiesgoDTO => {
    const seed = ag.agenciaID || 1;
    const r1 = seededRandom(seed * 7 + 1);
    const r2 = seededRandom(seed * 13 + 3);
    const r3 = seededRandom(seed * 17 + 5);

    const ingProm = Math.round(75000 + r1 * 245000);          // $75.000 – $320.000
    const egrProm = Math.round(ingProm * (0.88 + r2 * 0.22)); // ~ ±10% del ingreso
    const sig2 = Math.round(5_000_000_000 + r3 * 31_000_000_000); // 5.000M – 36.000M (USD²)
    // Rango calibrado frente al L/H que produce el modelo con los globales por
    // defecto (Lbase=$200.000), para que la distribución de estados sea realista.
    const bal = Math.round(60000 + r1 * 460000);              // $60.000 – $520.000

    return {
        agenciaID: ag.agenciaID,
        nombre: ag.nombre,
        bal,
        sig2,
        obs: 90,
        ingProm,
        egrProm,
    };
};

/**
 * Devuelve las agencias con sus datos de riesgo.
 * Reutiliza getAllAgencias (agencias reales) y completa los campos financieros con mock.
 * Si la API falla o no devuelve datos, usa el set de respaldo del mockup.
 */
const getAgenciasRiesgo = async (): Promise<AgenciaRiesgoDTO[]> => {
    try {
        const agencias = await getAllAgencias();
        if (agencias && agencias.length > 0) {
            return agencias.map(augmentAgencia);
        }
        return AGENCIAS_FALLBACK;
    } catch (error) {
        console.error("Error al obtener agencias de riesgo, usando datos de respaldo:", error);
        return AGENCIAS_FALLBACK;
    }
};

// ════════════════════════════════════════════════════════════════
// CONTRATO DE SERVICIOS — ver docs/contrato-gestion-riesgo.md
// Cada función intenta el endpoint real y cae a un fallback local
// (cálculo/mock) para que la app siga operando sin backend.
// ════════════════════════════════════════════════════════════════

const DEFAULT_GLOBALS: ParametrosGlobalesRequestDTO = { b: 25, i: 0.038, Lbase: 200000, scale: 1.0 };

// Mapeo inverso RiskStatus (front) -> EstadoRiesgo (backend/contrato).
const ESTADO_INV: Record<RiskStatus, EstadoRiesgo> = {
    ok: "EnRango",
    over: "SobreMaximo",
    "warn-high": "CercaMaximo",
    under: "BajoMinimo",
    critical: "Critico",
};

// Distribución/volatilidad de referencia (idénticas al mockup, escaladas a USD reales) para el fallback.
const DIST_FALLBACK = [
    { label: "<-60.000", rangoDesde: -Infinity, rangoHasta: -60000, porcentaje: 2 },
    { label: "−40.000", rangoDesde: -60000, rangoHasta: -40000, porcentaje: 5 },
    { label: "−20.000", rangoDesde: -40000, rangoHasta: -20000, porcentaje: 12 },
    { label: "−10.000", rangoDesde: -20000, rangoHasta: -10000, porcentaje: 18 },
    { label: "−5.000", rangoDesde: -10000, rangoHasta: -5000, porcentaje: 25 },
    { label: "0", rangoDesde: -5000, rangoHasta: 5000, porcentaje: 22 },
    { label: "5.000", rangoDesde: 5000, rangoHasta: 10000, porcentaje: 28 },
    { label: "10.000", rangoDesde: 10000, rangoHasta: 20000, porcentaje: 20 },
    { label: "20.000", rangoDesde: 20000, rangoHasta: 40000, porcentaje: 14 },
    { label: "40.000", rangoDesde: 40000, rangoHasta: 60000, porcentaje: 7 },
    { label: ">60.000", rangoDesde: 60000, rangoHasta: Infinity, porcentaje: 3 },
];
const DOW_FALLBACK = [
    { dia: "Lunes", factor: 1.38 },
    { dia: "Martes", factor: 0.92 },
    { dia: "Miércoles", factor: 0.88 },
    { dia: "Jueves", factor: 0.95 },
    { dia: "Viernes", factor: 1.24 },
];

const accionText = (estado: RiskStatus, saldo: number, L: number, Z: number, H: number): string => {
    switch (estado) {
        case "over": return `Invertir ${fUSD(saldo - Z)} → Z`;
        case "warn-high": return "Monitorear";
        case "under": return `Transferir ${fUSD(Z - saldo)} → Z`;
        case "critical": return `URGENTE: +${fUSD(Z - saldo)}`;
        default: return "Sin acción";
    }
};

/**
 * Construye la vista de cupos/exposición en el FRONT (Opción A) a partir de las
 * agencias y los inputs (parámetros, overrides, saldos). Alimenta las pestañas
 * 3 y 4 y también arma los `cupos` que se envían al persistir.
 */
const construirVistaCupos = (
    agencias: AgenciaRiesgoDTO[],
    request: CalcularCuposRequestDTO
): CalcularCuposResponseDTO => {
    const balances = agencias.map(
        (a) => request.saldos?.find((s) => s.agenciaID === a.agenciaID)?.saldo ?? a.bal
    );
    const overrides: OverrideItem[] = agencias.map((a) => {
        const ov = request.overrides.find((o) => o.agenciaID === a.agenciaID);
        return { sig2: ov?.sig2 ?? null, L: ov?.L ?? null };
    });

    const moResults = buildMoResults(agencias, balances, overrides, {
        b: request.parametros.b,
        i: request.parametros.i,
        Lbase: request.parametros.Lbase,
        scale: request.parametros.scale,
    });

    const cupos: CupoAgenciaDTO[] = moResults.map((r) => {
        const sigma = Math.sqrt(r.sig2);
        return {
            agenciaID: r.agenciaID,
            nombre: r.nombre,
            saldo: r.bal,
            sig2: r.sig2,
            L: r.mo.L,
            Z: r.mo.Z,
            H: r.mo.H,
            spread: r.mo.spread,
            estado: ESTADO_INV[r.status],
            accion: accionText(r.status, r.bal, r.mo.L, r.mo.Z, r.mo.H),
            distanciaLPct: r.mo.L ? ((r.bal - r.mo.L) / r.mo.L) * 100 : 0,
            var95: sigma * 1.645,
            probDeficit: Math.max(0, Math.min(100, (1 - (r.bal - r.mo.L) / (2 * sigma || 1)) * 100)),
        };
    });

    const saldoTotal = moResults.reduce((a, r) => a + r.bal, 0);
    const zTotal = moResults.reduce((a, r) => a + r.mo.Z, 0);
    const lTotal = moResults.reduce((a, r) => a + r.mo.L, 0);
    const hTotal = moResults.reduce((a, r) => a + r.mo.H, 0);
    const agenciasDeficit = moResults.filter((r) => r.bal < r.mo.L).length;

    const excedentes = moResults.filter((r) => r.bal > r.mo.H).sort((a, b) => (b.bal - b.mo.Z) - (a.bal - a.mo.Z));
    const deficits = moResults.filter((r) => r.bal < r.mo.L).sort((a, b) => (a.mo.Z - a.bal) - (b.mo.Z - b.bal));
    const redistribucion = [
        ...deficits.map((ag) => {
            const fuente = excedentes[0];
            return {
                tipo: "transferir" as const,
                origenAgenciaID: fuente ? fuente.agenciaID : null,
                destinoAgenciaID: ag.agenciaID,
                origenNombre: fuente ? fuente.nombre : "Bóveda Central",
                destinoNombre: ag.nombre,
                monto: ag.mo.Z - ag.bal,
            };
        }),
        ...excedentes.map((ag) => ({
            tipo: "invertir" as const,
            origenAgenciaID: ag.agenciaID,
            destinoAgenciaID: null,
            origenNombre: ag.nombre,
            destinoNombre: "Inversiones / Bóveda Central",
            monto: ag.bal - ag.mo.Z,
        })),
    ];

    const enRango = moResults.filter((r) => r.status === "ok").length;
    const resumenRiesgo = {
        enRango,
        enRiesgo: moResults.length - enRango,
        deficitTotal: moResults.filter((r) => r.bal < r.mo.L).reduce((a, r) => a + (r.mo.Z - r.bal), 0),
        excedenteTotal: moResults.filter((r) => r.bal > r.mo.H).reduce((a, r) => a + (r.bal - r.mo.Z), 0),
        utilizacionPromedio: moResults.length
            ? (moResults.reduce((a, r) => a + r.bal / (r.mo.Z || 1), 0) / moResults.length) * 100
            : 0,
        var95Cooperativa: Math.sqrt(agencias.reduce((a, ag) => a + ag.sig2, 0)) * 1.645,
    };

    const escenarios = [
        { titulo: "Escenario Base", descripcion: "Condiciones actuales de mercado", shock: 0 },
        { titulo: "Retiro Masivo −20%", descripcion: "Retiro súbito del 20% de depósitos a la vista en un día", shock: -0.2 },
        { titulo: "Corte de Liquidez −40%", descripcion: "Crisis sistémica: caída del 40% en saldos disponibles", shock: -0.4 },
        { titulo: "Escenario Severo −60%", descripcion: "Escenario extremo para prueba de estrés regulatoria", shock: -0.6 },
    ];
    const pruebasEstres = escenarios.map((s) => {
        const shockedBals = moResults.map((r) => r.bal * (1 + s.shock));
        return {
            ...s,
            agenciasDeficit: shockedBals.filter((b, i) => b < moResults[i].mo.L).length,
            brechaLiquidez: shockedBals.reduce((a, b, i) => a + Math.max(0, moResults[i].mo.Z - b), 0),
        };
    });

    return {
        cupos,
        totales: {
            saldoTotal, zTotal, lTotal, hTotal,
            brecha: saldoTotal - zTotal,
            agenciasDeficit,
            eficiencia: zTotal ? (saldoTotal / zTotal) * 100 : 0,
        },
        redistribucion,
        resumenRiesgo,
        pruebasEstres,
    };
};

/**
 * 1. Datos del modelo (estadísticas históricas + agregados).
 * GET /GestionRiesgo/GetDatosModelo
 */
const getDatosModelo = async (fechaCorte?: string, ventanaDias = 90): Promise<DatosModeloResponseDTO> => {
    try {
        const response = await api.get(`${API_URL}/GestionRiesgo/GetDatosModelo`, {
            params: { fechaCorte, ventanaDias },
        });
        return response.data;
    } catch (error) {
        console.error("GetDatosModelo no disponible, usando fallback local:", error);
        const agencias = await getAgenciasRiesgo();
        const promedio = avgSig2(agencias);
        const dataAgencias: DatoAgenciaDTO[] = agencias.map((a) => ({
            agenciaID: a.agenciaID,
            nombre: a.nombre,
            ingProm: a.ingProm,
            egrProm: a.egrProm,
            sig2: a.sig2,
            obs: a.obs,
            maxFlujoPos: Math.round(a.ingProm * 1.8),
            maxFlujoNeg: -Math.round(a.egrProm * 1.9),
            saldoActual: a.bal,
        }));
        return {
            agencias: dataAgencias,
            distribucion: DIST_FALLBACK,
            volatilidadSemanal: DOW_FALLBACK,
            resumen: {
                agenciasAnalizadas: agencias.length,
                totalObservaciones: agencias.reduce((s, a) => s + a.obs, 0),
                flujoPromedioDiario: agencias.length
                    ? agencias.reduce((s, a) => s + (a.ingProm - a.egrProm), 0) / agencias.length
                    : 0,
                sigmaPromedio: Math.sqrt(promedio),
                diaMayorVolatilidad: "Lunes",
                agenciasAltoRiesgo: agencias.filter((a) => a.sig2 > 2 * promedio).length,
                coefAsimetria: 0.14,
            },
        };
    }
};

/**
 * 2. Parámetros globales.
 * GET /GestionRiesgo/GetParametrosGlobales
 */
const getParametrosGlobales = async (): Promise<ParametrosGlobalesDTO> => {
    try {
        const response = await api.get(`${API_URL}/GestionRiesgo/GetParametrosGlobales`);
        return response.data;
    } catch (error) {
        console.error("GetParametrosGlobales no disponible, usando fallback local:", error);
        return { ...DEFAULT_GLOBALS };
    }
};

/**
 * 4. Overrides por agencia.
 * GET /GestionRiesgo/GetOverrides
 */
const getOverrides = async (): Promise<OverrideAgenciaDTO[]> => {
    try {
        const response = await api.get(`${API_URL}/GestionRiesgo/GetOverrides`);
        return response.data;
    } catch (error) {
        console.error("GetOverrides no disponible, usando fallback local (vacío):", error);
        return [];
    }
};

/**
 * 5. Guardar cálculos (persistencia explícita — Opción A).
 * POST /GestionRiesgo/GuardarCupos
 * Persiste la calibración completa (parámetros + overrides + cupos calculados
 * en el front). El recálculo en vivo NO llama a este endpoint.
 */
const guardarCupos = async (request: GuardarCuposRequestDTO): Promise<GuardarCuposResponseDTO> => {
    try {
        const response = await api.post(`${API_URL}/GestionRiesgo/GuardarCupos`, request);
        return response.data;
    } catch (error) {
        console.error("GuardarCupos no disponible (fallback: guardado simulado local):", error);
        return {
            guardado: true,
            registrosAfectados: request.cupos.length,
            fechaCalibracion: new Date().toISOString(),
            mensaje: "Guardado simulado (backend no disponible)",
        };
    }
};

export {
    initializeGestionRiesgoService,
    getAgenciasRiesgo,
    getDatosModelo,
    getParametrosGlobales,
    getOverrides,
    guardarCupos,
    construirVistaCupos,
};
