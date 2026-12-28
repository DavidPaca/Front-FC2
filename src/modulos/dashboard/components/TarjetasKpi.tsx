import React from "react";
import { Tooltip } from "antd";
import { InfoCircleOutlined } from "@ant-design/icons";
import GraficoECharts from "../../reportes/components/flujoCajaOperativoEstadistico/GraficoECharts";
import { KpiDashboardDTO, TonoKpi } from "../../../types/dashboard";
import { COLORES } from "../utils/formato";

const COLOR_TONO: Record<TonoKpi, string> = {
    azul: COLORES.azul,
    verde: COLORES.verde,
    rojo: COLORES.rojo,
    ambar: COLORES.ambar,
    violeta: COLORES.violeta,
};

const CLASE_TENDENCIA = {
    positiva: "bg-emerald-50 text-emerald-700",
    negativa: "bg-rose-50 text-rose-600",
    atencion: "bg-amber-50 text-amber-700",
};

const opcionSparkline = (serie: number[], color: string) => ({
    animation: false,
    grid: { left: 0, right: 0, top: 2, bottom: 2 },
    xAxis: { type: "category", show: false, data: serie.map((_, i) => i) },
    yAxis: { type: "value", show: false, scale: true },
    series: [
        {
            type: "line",
            data: serie,
            smooth: true,
            symbol: "none",
            lineStyle: { width: 1.5, color },
            areaStyle: { color, opacity: 0.1 },
        },
    ],
});

const TarjetaKpi: React.FC<{ kpi: KpiDashboardDTO }> = ({ kpi }) => {
    const color = COLOR_TONO[kpi.tono];
    const sinDatos = kpi.valor === null;
    const negativo = !sinDatos && kpi.valor!.startsWith("-");
    return (
        <div
            className="bg-white rounded-xl border border-slate-200 shadow-sm px-3 py-2.5 flex flex-col min-w-0"
            style={{ borderTop: `3px solid ${sinDatos ? "#cbd5e1" : color}` }}
        >
            <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                <span className="truncate" title={kpi.titulo}>{kpi.titulo}</span>
                <Tooltip title={kpi.ayuda}>
                    <InfoCircleOutlined className="text-slate-400 cursor-help" />
                </Tooltip>
            </div>
            <div
                className={`text-[20px] font-bold tabular-nums truncate mt-0.5 ${sinDatos ? "text-slate-300" : negativo ? "text-rose-600" : "text-slate-800"}`}
                title={kpi.valor ?? "Sin datos"}
            >
                {kpi.valor ?? "Sin datos"}
            </div>
            <div className="text-[10px] text-slate-400 truncate" title={kpi.detalle}>{kpi.detalle}</div>
            {kpi.serie.length > 1 ? (
                <GraficoECharts option={opcionSparkline(kpi.serie, color)} style={{ height: 34 }} className="my-1" />
            ) : (
                <div className="h-[34px] my-1" />
            )}
            {kpi.variacion && kpi.tendencia ? (
                <span className={`self-start text-[10px] px-1.5 py-0.5 rounded truncate max-w-full ${CLASE_TENDENCIA[kpi.tendencia]}`} title={kpi.variacion}>
                    {kpi.variacion}
                </span>
            ) : (
                <span className="text-[10px] text-slate-300">{sinDatos ? "—" : kpi.variacion ?? ""}</span>
            )}
        </div>
    );
};

/** Fila de indicadores clave: 1 → 2 → 3 → 6 columnas según el ancho. */
const TarjetasKpi: React.FC<{ kpis: KpiDashboardDTO[] }> = ({ kpis }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
        {kpis.map((k) => (
            <TarjetaKpi key={k.id} kpi={k} />
        ))}
    </div>
);

export default TarjetasKpi;
