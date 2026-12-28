import React from "react";
import { Button, Select, Tooltip } from "antd";
import { CalendarOutlined, ClockCircleOutlined, DownloadOutlined, FilterOutlined, FundOutlined, ReloadOutlined } from "@ant-design/icons";
import { DashboardFiltros } from "../../../types/dashboard";
import { Horizonte, PeriodoProyeccionDTO } from "../../../types/flujoCajaOperativoEstadistico";
import { HORIZONTES_DASHBOARD } from "../../../services/dashboardService";

interface Props {
    filtros: DashboardFiltros;
    periodos: PeriodoProyeccionDTO[];
    onCambiar: (filtros: DashboardFiltros) => void;
    onRefrescar: () => void;
    onExportar: () => void;
    cargando: boolean;
    puedeExportar: boolean;
    numAgencias?: number | null;
    numBovedas?: number | null;
    /** Corte contable de la proyección cargada (texto del backend). */
    corte?: string | null;
}

const Filtro: React.FC<{ etiqueta: string; icono: React.ReactNode; children: React.ReactNode }> = ({
    etiqueta,
    icono,
    children,
}) => (
    <div className="flex flex-col border border-slate-200 rounded-lg px-2.5 pt-1 bg-white">
        <span className="text-[9px] font-semibold text-slate-400 uppercase leading-none">{etiqueta}</span>
        <div className="flex items-center gap-1 text-slate-500">
            {icono}
            {children}
        </div>
    </div>
);

/** undefined = aún cargando · null = la fuente no tiene datos. */
const cantidad = (n: number | null | undefined, singular: string, plural: string) =>
    n === undefined ? `${plural}: …` : n === null ? `${plural}: sin datos` : `${n} ${n === 1 ? singular : plural}`;

/**
 * Encabezado del dashboard. Es `sticky`: permanece visible al desplazarse
 * para que los filtros y el estado del corte estén siempre a la vista.
 */
const EncabezadoDashboard: React.FC<Props> = ({
    filtros,
    periodos,
    onCambiar,
    onRefrescar,
    onExportar,
    cargando,
    puedeExportar,
    numAgencias,
    numBovedas,
    corte,
}) => (
    <div className="sticky top-0 z-30 -mx-1 px-1 pb-2 bg-[#f0f2f5]">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-3 py-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                <div className="flex flex-1 items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 shrink-0 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                        <FundOutlined className="text-lg" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h1 className="text-[15px] font-bold text-slate-800 leading-tight m-0">Dashboard Gerencial</h1>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                Flujo de Caja
                            </span>
                        </div>
                        <p className="text-[10px] text-slate-400 m-0 truncate">
                            Resumen consolidado del flujo proyectado, precisión del modelo, agencias, bóvedas y calendario
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap lg:flex-nowrap items-stretch gap-1.5 shrink-0">
                    <Filtro etiqueta="Fecha de corte" icono={<CalendarOutlined />}>
                        <Select
                            variant="borderless"
                            size="small"
                            className="w-[130px]"
                            value={filtros.fechaCorte || undefined}
                            placeholder="Sin períodos"
                            onChange={(fechaCorte) => onCambiar({ ...filtros, fechaCorte })}
                            options={periodos.map((p) => ({ value: p.fecha, label: p.etiqueta.toUpperCase() }))}
                        />
                    </Filtro>
                    <Filtro etiqueta="Horizonte" icono={<FilterOutlined />}>
                        <Select
                            variant="borderless"
                            size="small"
                            className="w-[110px]"
                            value={filtros.horizonte}
                            onChange={(horizonte: Horizonte) => onCambiar({ ...filtros, horizonte })}
                            options={HORIZONTES_DASHBOARD}
                        />
                    </Filtro>
                    <Tooltip title="Actualizar">
                        <Button className="h-auto min-h-[40px] rounded-lg" icon={<ReloadOutlined spin={cargando} />} onClick={onRefrescar} />
                    </Tooltip>
                    <Button
                        type="primary"
                        className="h-auto min-h-[40px] rounded-lg !bg-slate-900 hover:!bg-slate-700 font-semibold disabled:!bg-slate-300"
                        icon={<DownloadOutlined />}
                        disabled={!puedeExportar}
                        onClick={onExportar}
                    >
                        Exportar informe
                    </Button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 mt-2 pt-1.5 border-t border-slate-100 text-[10px] text-slate-400">
                <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${cargando ? "bg-amber-400" : "bg-emerald-500"}`} />
                    <b className="text-slate-600">{cargando ? "Actualizando…" : "En línea"}</b>
                    <span>
                        · Moneda: USD ($) · Modelo: Flujo de Caja Operativo Estadístico ·{" "}
                        {cantidad(numAgencias, "agencia", "agencias")} · {cantidad(numBovedas, "bóveda", "bóvedas")}
                    </span>
                </div>
                <div>
                    <ClockCircleOutlined /> Corte contable: {corte === undefined ? "…" : corte ?? "sin datos"}
                </div>
            </div>
        </div>
    </div>
);

export default EncabezadoDashboard;
