// ════════════════════════════════════════════════════════════════
// Tipos del Dashboard Gerencial de Flujo de Caja
//
// El dashboard solo muestra información que existe en el sistema. Cada
// fuente se carga por separado: si una falla o no tiene datos, su
// sección muestra «Sin datos» sin afectar al resto.
// ════════════════════════════════════════════════════════════════

import { AgenciaDTO } from "./agencia";
import { BovedaDTO } from "./boveda";
import { BovedaTransportadoraDTO } from "./bovedaTransportadora";
import {
    BacktestVM,
    Horizonte,
    PeriodoProyeccionDTO,
    ProyeccionResponseDTO,
    SendaAgregadaVM,
} from "./flujoCajaOperativoEstadistico";

/** Respuesta de Feriado/GetAll. */
export interface FeriadoDashboardDTO {
    fechaID: number;
    /** Fecha ISO. */
    fecha: string;
    descripcion: string;
    esNacional: number;
    estado: string;
    agencias: { id: number; nombre: string }[];
}

export type NivelAlerta = "critico" | "advertencia";

export interface AlertaDashboardDTO {
    id: string;
    nivel: NivelAlerta;
    titulo: string;
    /** Cifra destacada junto al título. */
    etiqueta: string;
    descripcion: string;
    accion?: string;
    /** Ruta del módulo donde se atiende la alerta. */
    ruta?: string;
}

export type TonoKpi = "azul" | "verde" | "rojo" | "ambar" | "violeta";

export interface KpiDashboardDTO {
    id: string;
    titulo: string;
    /** null → la tarjeta muestra «Sin datos». */
    valor: string | null;
    detalle: string;
    variacion?: string;
    tendencia?: "positiva" | "negativa" | "atencion";
    tono: TonoKpi;
    /** Serie histórica para el sparkline (vacía si no hay historia). */
    serie: number[];
    ayuda: string;
}

/** Fuente de datos con su estado de carga. */
export interface Fuente<T> {
    datos: T | null;
    /** Motivo por el que no hay datos (se muestra junto a «Sin datos»). */
    motivo?: string;
}

export interface TotalesProyeccion {
    saldoInicial: number;
    totalEntradas: number;
    totalSalidas: number;
    neto: number;
    saldoFinal: number;
    sigmaNeto: number;
}

/** Proyección estadística del período (módulo Flujo de Caja Operativo Estadístico). */
export interface ProyeccionDashboard {
    proyeccion: ProyeccionResponseDTO;
    senda: SendaAgregadaVM;
    backtest: BacktestVM | null;
    totales: TotalesProyeccion;
}

export interface DashboardResponseDTO {
    periodo: PeriodoProyeccionDTO;
    horizonte: Horizonte;
    consultado: string;
    proyeccion: Fuente<ProyeccionDashboard>;
    agencias: Fuente<AgenciaDTO[]>;
    bovedas: Fuente<BovedaDTO[]>;
    bovedasTransportadora: Fuente<BovedaTransportadoraDTO[]>;
    feriados: Fuente<FeriadoDashboardDTO[]>;
    alertas: AlertaDashboardDTO[];
    kpis: KpiDashboardDTO[];
}

export interface DashboardFiltros {
    /** Fin de mes del período proyectado (parámetro `fecha` de ProyeccionFCO). */
    fechaCorte: string;
    horizonte: Horizonte;
}
