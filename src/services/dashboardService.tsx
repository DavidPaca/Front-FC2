import api from "../interceptors/authInterceptor";
import { RoutesConfig } from "../types/routesConfig";
import { AgenciaDTO } from "../types/agencia";
import { BovedaDTO } from "../types/boveda";
import { BovedaTransportadoraDTO } from "../types/bovedaTransportadora";
import { Horizonte, PeriodoProyeccionDTO, RubroProyeccionDTO } from "../types/flujoCajaOperativoEstadistico";
import {
    AlertaDashboardDTO,
    DashboardFiltros,
    DashboardResponseDTO,
    FeriadoDashboardDTO,
    Fuente,
    KpiDashboardDTO,
    ProyeccionDashboard,
} from "../types/dashboard";
import { getPeriodos, getReporteProyeccion } from "./flujoCajaOperativoEstadisticoService";
import {
    calcularTotales,
    conf,
    construirBacktest,
    construirSenda,
} from "../modulos/reportes/flujoCajaOperativoEstadistico/utils/flujoEstadistico";

// ════════════════════════════════════════════════════════════════
// Dashboard Gerencial — SOLO datos reales del sistema.
//
// Fuentes:
//   · Proyección estadística ...... ProyeccionFCO/GetFlujo, GetDiagnostico, GetBacktesting
//   · Agencias .................... Agencia/GetAll
//   · Bóvedas ..................... Boveda/GetAll
//   · Bóvedas transportadoras ..... BovedaTransportadora/GetAll
//   · Feriados .................... Feriado/GetAll
//
// Cada fuente se carga por separado. Si falla o viene vacía, su sección
// muestra «Sin datos»; nunca se sustituye por cifras de demostración.
// Los datos de respaldo del módulo estadístico también se descartan.
// ════════════════════════════════════════════════════════════════

var API_URL = "";

const initializeDashboardService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log("Dashboard Service inicializado: ", API_URL);
};

export const HORIZONTES_DASHBOARD: { value: Horizonte; label: string }[] = [
    { value: "M", label: "Mensual" },
    { value: "T", label: "Trimestral" },
    { value: "A", label: "Anual" },
];

const SIN_CONEXION = "No se pudo consultar el servicio.";

/** GET a un catálogo. El dashboard maneja la caída por su cuenta (sin redirigir a /500). */
const obtenerCatalogo = async <T,>(ruta: string, nombre: string): Promise<Fuente<T[]>> => {
    try {
        const response = await api.get(`${API_URL}/${ruta}`, { omitirRedireccion500: true } as any);
        const datos: T[] = Array.isArray(response.data) ? response.data : response.data?.data ?? [];
        return datos.length ? { datos } : { datos: null, motivo: `No hay ${nombre} registradas en el sistema.` };
    } catch (error) {
        console.error(`Dashboard: no se pudo obtener ${nombre}:`, error);
        return { datos: null, motivo: SIN_CONEXION };
    }
};

const obtenerProyeccion = async (fecha: string, horizonte: Horizonte): Promise<Fuente<ProyeccionDashboard>> => {
    try {
        const reporte = await getReporteProyeccion(fecha);
        // El módulo estadístico cae a una copia de respaldo si la API no
        // responde. En el dashboard esas cifras no se muestran.
        if (reporte.esRespaldo) return { datos: null, motivo: SIN_CONEXION };
        // Sin diagnóstico real no hay MASE ni Ljung-Box: la confianza de los
        // rubros saldría de la copia de respaldo, así que se descarta todo.
        if (reporte.diagnosticoEsRespaldo) return { datos: null, motivo: "El servicio de diagnóstico de modelos no respondió." };
        const totales = calcularTotales(reporte.proyeccion, horizonte);
        return {
            datos: {
                proyeccion: reporte.proyeccion,
                senda: construirSenda(reporte.senda),
                backtest:
                    reporte.proyeccion.tieneBacktest && !reporte.backtestingEsRespaldo
                        ? construirBacktest(reporte.proyeccion, reporte.backtesting)
                        : null,
                totales: {
                    saldoInicial: totales.saldoInicial,
                    totalEntradas: totales.totalEntradas,
                    totalSalidas: totales.totalSalidas,
                    neto: totales.neto,
                    saldoFinal: totales.saldoFinal,
                    sigmaNeto: totales.sigmaNeto,
                },
            },
        };
    } catch (error) {
        console.error("Dashboard: no hay proyección para el período:", error);
        return { datos: null, motivo: "No existe una proyección calculada para este período." };
    }
};

const usd = (v: number) => `${v < 0 ? "-" : ""}$${Math.round(Math.abs(v)).toLocaleString("en-US")}`;

/** Suma punto a punto la historia reciente de un grupo de rubros. */
const historiaAgregada = (rubros: RubroProyeccionDTO[], signo: (r: RubroProyeccionDTO) => number = () => 1) => {
    if (!rubros.length) return [];
    const n = Math.min(...rubros.map((r) => r.historico?.length ?? 0));
    return Array.from({ length: n }, (_, i) => rubros.reduce((s, r) => s + signo(r) * r.historico[r.historico.length - n + i], 0));
};

const construirKpis = (p: ProyeccionDashboard | null, horizonte: Horizonte): KpiDashboardDTO[] => {
    const etiqueta = p?.proyeccion.etiquetas[horizonte] ?? "";
    const rubros = p?.proyeccion.rubros ?? [];
    const entradas = rubros.filter((r) => r.tipo === "E");
    const salidas = rubros.filter((r) => r.tipo === "S");
    const t = p?.totales;
    const bt = p?.backtest;
    const cobertura = bt && bt.n ? (bt.dentro / bt.n) * 100 : null;
    const errorRel = bt && bt.bruto ? (Math.abs(bt.errorNeto) / bt.bruto) * 100 : null;

    return [
        {
            id: "saldo-inicial",
            titulo: "Saldo inicial",
            valor: t ? usd(t.saldoInicial) : null,
            detalle: p ? `Fondos disponibles al corte ${p.proyeccion.corte}` : "Fondos disponibles al corte",
            tono: "azul",
            serie: [],
            ayuda: "Fondos disponibles al corte contable usado por la proyección estadística.",
        },
        {
            id: "entradas",
            titulo: "Entradas proyectadas",
            valor: t ? usd(t.totalEntradas) : null,
            detalle: p ? `${entradas.length} rubros · ${etiqueta}` : "Total de rubros de entrada",
            tono: "verde",
            serie: historiaAgregada(entradas),
            ayuda: "Suma de la proyección de todos los rubros de entrada en el horizonte seleccionado.",
        },
        {
            id: "salidas",
            titulo: "Salidas proyectadas",
            valor: t ? usd(t.totalSalidas) : null,
            detalle: p ? `${salidas.length} rubros · ${etiqueta}` : "Total de rubros de salida",
            tono: "rojo",
            serie: historiaAgregada(salidas),
            ayuda: "Suma de la proyección de todos los rubros de salida en el horizonte seleccionado.",
        },
        {
            id: "neto",
            titulo: "Flujo neto proyectado",
            valor: t ? usd(t.neto) : null,
            detalle: p ? `Entradas − salidas · ${etiqueta}` : "Entradas menos salidas",
            variacion: t && t.saldoInicial ? `${t.neto >= 0 ? "+" : ""}${((t.neto / t.saldoInicial) * 100).toFixed(1)}% del saldo inicial` : undefined,
            tendencia: t ? (t.neto < 0 ? "negativa" : "positiva") : undefined,
            tono: t && t.neto < 0 ? "rojo" : "verde",
            serie: historiaAgregada(rubros, (r) => (r.tipo === "E" ? 1 : -1)),
            ayuda: "Diferencia entre entradas y salidas proyectadas.",
        },
        {
            id: "saldo-final",
            titulo: "Saldo final estimado",
            valor: t ? usd(t.saldoFinal) : null,
            detalle: t ? `Intervalo 80%: ±${usd(t.sigmaNeto)}` : "Saldo inicial + flujo neto",
            tendencia: t ? (t.saldoFinal < t.saldoInicial ? "atencion" : "positiva") : undefined,
            variacion: t ? (t.saldoFinal < t.saldoInicial ? "▼ Menor al saldo inicial" : "▲ Mayor al saldo inicial") : undefined,
            tono: "violeta",
            serie: [],
            ayuda: "Saldo inicial más el flujo neto proyectado del horizonte.",
        },
        {
            id: "precision",
            titulo: "Precisión del modelo",
            valor: cobertura !== null ? `${cobertura.toFixed(0)}%` : null,
            detalle: bt ? `${bt.dentro} de ${bt.n} rubros dentro de la banda 80%` : "Backtesting del período anterior",
            variacion: errorRel !== null ? `Error del neto: ${errorRel.toFixed(1)}%` : undefined,
            tendencia: cobertura !== null ? (cobertura >= 80 ? "positiva" : "atencion") : undefined,
            tono: "ambar",
            serie: [],
            ayuda: "Porcentaje de rubros cuyo valor real cayó dentro del intervalo de confianza del 80% (meta ≥ 80%).",
        },
    ];
};

const construirAlertas = (
    p: Fuente<ProyeccionDashboard>,
    bovedas: Fuente<BovedaDTO[]>,
    horizonte: Horizonte,
    periodo: PeriodoProyeccionDTO
): AlertaDashboardDTO[] => {
    const alertas: AlertaDashboardDTO[] = [];
    const rutaEstadistico = "/Dashboard/Reportes/FlujoCajaOperativoEstadistico";

    if (!p.datos) {
        alertas.push({
            id: "sin-proyeccion",
            nivel: "critico",
            titulo: `No hay proyección disponible para ${periodo.etiqueta}`,
            etiqueta: "Sin datos",
            descripcion: p.motivo ?? "La proyección estadística del período no está disponible.",
            ruta: rutaEstadistico,
        });
    } else {
        const { totales, proyeccion, backtest } = p.datos;
        const etiqueta = proyeccion.etiquetas[horizonte];

        if (totales.neto < 0) {
            alertas.push({
                id: "neto-negativo",
                nivel: "critico",
                titulo: "Las salidas proyectadas superan a las entradas",
                etiqueta: `Neto: ${usd(totales.neto)} | ${etiqueta}`,
                descripcion: `El saldo pasaría de ${usd(totales.saldoInicial)} a ${usd(totales.saldoFinal)} al cierre del horizonte.`,
                accion: "Ver flujo proyectado",
                ruta: rutaEstadistico,
            });
        }

        if (backtest && backtest.n) {
            const cobertura = (backtest.dentro / backtest.n) * 100;
            if (cobertura < 80) {
                const mayor = backtest.orden[0];
                alertas.push({
                    id: "precision-modelo",
                    nivel: "advertencia",
                    titulo: "El modelo pierde precisión en el backtesting",
                    etiqueta: `Cobertura banda 80%: ${cobertura.toFixed(0)}% (meta ≥ 80%)`,
                    descripcion: mayor
                        ? `El rubro «${mayor.rubro}» concentra el ${mayor.pct.toFixed(0)}% del error absoluto acumulado.`
                        : "Varios rubros quedaron fuera de su intervalo de confianza.",
                    ruta: rutaEstadistico,
                });
            }
        }

        const baja = proyeccion.rubros.filter((r) => conf(r).nivel === "Baja");
        if (baja.length) {
            alertas.push({
                id: "confianza-baja",
                nivel: "advertencia",
                titulo: `${baja.length} rubro${baja.length > 1 ? "s" : ""} con confianza baja en la proyección`,
                etiqueta: "No superan al modelo ingenuo",
                descripcion: baja.map((r) => r.rubro).slice(0, 4).join(", ") + (baja.length > 4 ? "…" : "."),
                ruta: rutaEstadistico,
            });
        }
    }

    if (bovedas.datos) {
        const sinCupo = bovedas.datos.filter((b) => !b.limiteInferior && !b.limiteSuperior && !b.saldoOptimo);
        if (sinCupo.length) {
            alertas.push({
                id: "bovedas-sin-cupo",
                nivel: "advertencia",
                titulo: `${sinCupo.length} de ${bovedas.datos.length} bóvedas no tienen cupos configurados`,
                etiqueta: "Límite inferior, superior y saldo óptimo en 0",
                descripcion: sinCupo.map((b) => `${b.codigo} (${b.agenciaNombre})`).slice(0, 4).join(", ") + (sinCupo.length > 4 ? "…" : "."),
                accion: "Configurar bóvedas",
                ruta: "/Dashboard/Mantenimiento/Boveda",
            });
        }
    }

    return alertas.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === "critico" ? -1 : 1));
};

/** Períodos con proyección calculada (alimentan el selector «Fecha de corte»). */
export const getPeriodosDashboard = getPeriodos;

export const getDashboard = async (filtros: DashboardFiltros): Promise<DashboardResponseDTO> => {
    const periodos = await getPeriodos();
    const periodo = periodos.find((p) => p.fecha === filtros.fechaCorte) ?? {
        periodo: filtros.fechaCorte.slice(0, 7),
        etiqueta: filtros.fechaCorte,
        fecha: filtros.fechaCorte,
    };

    const [proyeccion, agencias, bovedas, bovedasTransportadora, feriados] = await Promise.all([
        obtenerProyeccion(filtros.fechaCorte, filtros.horizonte),
        obtenerCatalogo<AgenciaDTO>("Agencia/GetAll", "agencias"),
        obtenerCatalogo<BovedaDTO>("Boveda/GetAll", "bóvedas"),
        obtenerCatalogo<BovedaTransportadoraDTO>("BovedaTransportadora/GetAll", "bóvedas transportadoras"),
        obtenerCatalogo<FeriadoDashboardDTO>("Feriado/GetAll", "feriados"),
    ]);

    return {
        periodo,
        horizonte: filtros.horizonte,
        consultado: new Date().toISOString(),
        proyeccion,
        agencias,
        bovedas,
        bovedasTransportadora,
        feriados,
        alertas: construirAlertas(proyeccion, bovedas, filtros.horizonte, periodo),
        kpis: construirKpis(proyeccion.datos, filtros.horizonte),
    };
};

export { initializeDashboardService };
