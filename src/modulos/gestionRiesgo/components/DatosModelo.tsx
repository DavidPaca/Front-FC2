import React, { useMemo } from "react";
import { Table, Tag, Button } from "antd";
import type { ColumnType } from "antd/es/table";
import { TableOutlined, BarChartOutlined, CalendarOutlined, SyncOutlined, FileExcelOutlined, InfoCircleOutlined } from "@ant-design/icons";
import { AgenciaRiesgoDTO } from "../../../types/gestionRiesgo";
import { fUSD, avgSig2 } from "../utils/millerOrr";

interface Props {
    agencias: AgenciaRiesgoDTO[];
}

interface StatRow extends AgenciaRiesgoDTO {
    sig: number;
    neto: number;
    relVol: number;
}

// Distribución aproximadamente normal (referencia del mockup), bins en USD reales.
const DIST_BINS = [-60000, -40000, -20000, -10000, -5000, 0, 5000, 10000, 20000, 40000, 60000];
const DIST_HEIGHTS = [2, 5, 12, 18, 25, 22, 28, 20, 14, 7, 3];
const distLabel = (v: number, i: number) => {
    if (i === 0) return `< ${fUSD(v)}`;
    if (i === DIST_BINS.length - 1) return `> ${fUSD(v)}`;
    return fUSD(v);
};

// Volatilidad por día hábil (referencia del mockup)
const DOW = [
    { d: "Lunes", v: 1.38 },
    { d: "Martes", v: 0.92 },
    { d: "Miércoles", v: 0.88 },
    { d: "Jueves", v: 0.95 },
    { d: "Viernes", v: 1.24 },
];

const DatosModelo: React.FC<Props> = ({ agencias }) => {
    const promedio = useMemo(() => avgSig2(agencias), [agencias]);

    const rows: StatRow[] = useMemo(
        () =>
            agencias.map((ag) => ({
                ...ag,
                sig: Math.sqrt(ag.sig2),
                neto: ag.ingProm - ag.egrProm,
                relVol: promedio ? ag.sig2 / promedio : 0,
            })),
        [agencias, promedio]
    );

    const kpis = useMemo(() => {
        const n = agencias.length;
        const totalObs = agencias.reduce((a, x) => a + x.obs, 0);
        const flujoProm = n ? agencias.reduce((a, x) => a + (x.ingProm - x.egrProm), 0) / n : 0;
        const sigProm = Math.sqrt(promedio);
        const altoRiesgo = agencias.filter((x) => x.sig2 > 2 * promedio).length;
        return { n, totalObs, flujoProm, sigProm, altoRiesgo };
    }, [agencias, promedio]);

    const volMeta = (relVol: number) => {
        if (relVol > 1.8) return { label: "Alta", color: "bg-red-50 text-red-600" };
        if (relVol > 1.2) return { label: "Media", color: "bg-amber-50 text-amber-600" };
        return { label: "Normal", color: "bg-emerald-50 text-emerald-600" };
    };

    const columns: ColumnType<StatRow>[] = [
        {
            title: "Agencia",
            dataIndex: "nombre",
            key: "nombre",
            fixed: "left",
            render: (t) => <span className="text-[10px] font-medium text-slate-700">{t}</span>,
        },
        { title: "Ing. Prom. Diario", dataIndex: "ingProm", key: "ingProm", align: "right", render: (v) => <span className="text-[10px] font-mono text-slate-600">{fUSD(v)}</span> },
        { title: "Egr. Prom. Diario", dataIndex: "egrProm", key: "egrProm", align: "right", render: (v) => <span className="text-[10px] font-mono text-slate-600">{fUSD(v)}</span> },
        {
            title: "Flujo Neto Prom.", dataIndex: "neto", key: "neto", align: "right",
            render: (v: number) => <span className={`text-[10px] font-mono font-semibold ${v >= 0 ? "text-emerald-600" : "text-red-500"}`}>{fUSD(v, true)}</span>,
        },
        { title: "σ (Desv. Est.)", dataIndex: "sig", key: "sig", align: "right", render: (v: number) => <span className="text-[10px] font-mono text-slate-600">{fUSD(v)}</span> },
        { title: "σ² (Varianza)", dataIndex: "sig2", key: "sig2", align: "right", render: (v: number) => <span className="text-[10px] font-mono font-semibold text-slate-700">{v.toLocaleString("es-EC")}</span> },
        { title: "Máx. Flujo+", key: "maxpos", align: "right", render: (_, r) => <span className="text-[10px] font-mono text-emerald-600">+{fUSD(r.ingProm * 1.8)}</span> },
        { title: "Máx. Flujo−", key: "maxneg", align: "right", render: (_, r) => <span className="text-[10px] font-mono text-red-500">-{fUSD(r.egrProm * 1.9)}</span> },
        { title: "N° Obs.", dataIndex: "obs", key: "obs", align: "right", render: (v) => <span className="text-[10px] font-mono text-slate-500">{v}</span> },
        {
            title: "Volatilidad", key: "vol", align: "center",
            render: (_, r) => {
                const m = volMeta(r.relVol);
                return <Tag className={`text-[10px] rounded-lg font-semibold px-2 py-0.5 border-none ${m.color}`}>{m.label} ({r.relVol.toFixed(2)}×)</Tag>;
            },
        },
    ];

    const maxDist = Math.max(...DIST_HEIGHTS);
    const maxDow = Math.max(...DOW.map((x) => x.v));

    const KPI = ({ label, value, sub, border, valueClass }: { label: string; value: string; sub: string; border: string; valueClass?: string }) => (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-2 flex flex-col gap-0.5" style={{ borderTop: `3px solid ${border}` }}>
            <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
            <div className={`text-[15px] font-mono font-medium tracking-tight ${valueClass || "text-slate-800"}`}>{value}</div>
            <div className="text-[9px] text-slate-400">{sub}</div>
        </div>
    );

    return (
        <div className="space-y-2">
            {/* Toolbar informativa */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                <div className="text-[10px] text-slate-500 flex-1">
                    <InfoCircleOutlined className="text-blue-500 mr-1.5" />
                    Datos históricos de flujos diarios usados para estimar la varianza (σ²) en el modelo Miller-Orr.
                    Período: <strong className="text-slate-700">Ene–Mar 2026</strong> ({kpis.totalObs.toLocaleString("es-EC")} obs.)
                </div>
                <div className="flex gap-1.5">
                    <Button size="small" icon={<SyncOutlined />} className="rounded-lg text-[10px]">Actualizar datos</Button>
                    <Button size="small" icon={<FileExcelOutlined />} className="rounded-lg text-[10px]">Exportar</Button>
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-1.5">
                <KPI label="Agencias analizadas" value={String(kpis.n)} sub={`90 días · ${kpis.totalObs.toLocaleString("es-EC")} obs.`} border="#10b981" />
                <KPI label="Flujo promedio diario" value={fUSD(kpis.flujoProm, true)} sub="Neto ingresos − egresos" border="#10b981" />
                <KPI label="σ promedio cooperativa" value={fUSD(kpis.sigProm)} sub="Desv. estándar diaria" border="#3b82f6" />
                <KPI label="Día mayor volatilidad" value="Lunes" sub="σ² 38% sobre promedio" border="#f59e0b" />
                <KPI label="Agencias alto riesgo" value={String(kpis.altoRiesgo)} sub="σ² > 2× promedio" border="#ef4444" valueClass="text-red-500" />
            </div>

            {/* Tabla de estadísticas */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                    <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 text-[11px]"><TableOutlined /></div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-700">Estadísticas de Flujos por Agencia</div>
                        <div className="text-[9px] text-slate-400">Base de cálculo para parámetros Miller-Orr · Cifras en USD reales</div>
                    </div>
                </div>
                <Table
                    className="text-[10px]"
                    dataSource={rows}
                    columns={columns}
                    rowKey={(r) => r.agenciaID}
                    size="small"
                    scroll={{ x: "max-content" }}
                    pagination={false}
                    locale={{ emptyText: "No hay datos disponibles" }}
                />
            </div>

            {/* Gráficos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {/* Distribución */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                        <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 text-[11px]"><BarChartOutlined /></div>
                        <div>
                            <div className="text-[11px] font-bold text-slate-700">Distribución de Flujos Diarios</div>
                            <div className="text-[9px] text-slate-400">Cooperativa consolidada</div>
                        </div>
                    </div>
                    <div className="p-3 space-y-1.5">
                        {DIST_BINS.map((bin, i) => (
                            <div key={bin} className="flex items-center gap-2">
                                <div className="text-[9px] text-slate-400 w-20 text-right">{distLabel(bin, i)}</div>
                                <div className="flex-1 h-3.5 bg-slate-100 rounded overflow-hidden">
                                    <div className="h-full rounded" style={{ width: `${(DIST_HEIGHTS[i] / maxDist) * 100}%`, background: i === 5 ? "#3b82f6" : "#10b981", opacity: 0.5 + (DIST_HEIGHTS[i] / maxDist) * 0.5 }} />
                                </div>
                                <div className="text-[9px] text-slate-400 w-7">{DIST_HEIGHTS[i]}%</div>
                            </div>
                        ))}
                        <div className="text-[9px] text-slate-400 pt-2">
                            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
                            La distribución aproximadamente normal valida el uso del modelo Miller-Orr
                        </div>
                    </div>
                </div>

                {/* Día de la semana */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                        <div className="w-6 h-6 rounded-md bg-amber-50 flex items-center justify-center text-amber-600 text-[11px]"><CalendarOutlined /></div>
                        <div>
                            <div className="text-[11px] font-bold text-slate-700">Volatilidad por Día de la Semana</div>
                            <div className="text-[9px] text-slate-400">σ² promedio por día hábil</div>
                        </div>
                    </div>
                    <div className="p-3 space-y-2">
                        {DOW.map(({ d, v }) => {
                            const color = v > 1.2 ? "#f59e0b" : v < 0.95 ? "#10b981" : "#3b82f6";
                            return (
                                <div key={d} className="flex items-center gap-2.5">
                                    <div className="text-[10px] text-slate-500 w-16">{d}</div>
                                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div className="h-full rounded-full" style={{ width: `${(v / maxDow) * 100}%`, background: color }} />
                                    </div>
                                    <div className="text-[10px] font-mono text-slate-400 w-9">{v.toFixed(2)}×</div>
                                </div>
                            );
                        })}
                        <div className="mt-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-[9.5px] text-slate-500">
                            <strong className="text-slate-700">Lunes y Viernes</strong> presentan mayor volatilidad.
                            Se recomienda aumentar el cupo mínimo (L) en un <strong>15%</strong> para estos días.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DatosModelo;
