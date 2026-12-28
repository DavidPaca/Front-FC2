import React, { useMemo, useState } from "react";
import { Segmented } from "antd";
import { AimOutlined, BarChartOutlined, LineChartOutlined, RiseOutlined, UnorderedListOutlined } from "@ant-design/icons";
import GraficoECharts from "../../reportes/components/flujoCajaOperativoEstadistico/GraficoECharts";
import { intervalo } from "../../reportes/flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import { Fuente, ProyeccionDashboard } from "../../../types/dashboard";
import { BacktestVM, Horizonte } from "../../../types/flujoCajaOperativoEstadistico";
import { COLORES, fmtCompacto, fmtUSD } from "../utils/formato";
import SinDatos from "./SinDatos";

type Vista = "saldo" | "neto" | "rubros" | "backtest";

/** Meses que cubre cada horizonte (se resaltan en los gráficos mensuales). */
export const MESES_HORIZONTE: Record<Horizonte, number> = { M: 1, T: 3, A: 12 };

const ejeY = () => ({
    type: "value",
    scale: true,
    axisLabel: { color: COLORES.eje, fontSize: 10, formatter: fmtCompacto },
    splitLine: { lineStyle: { color: COLORES.grilla } },
});

const ejeX = (data: string[], boundaryGap = false) => ({
    type: "category",
    data,
    boundaryGap,
    axisLabel: { color: COLORES.eje, fontSize: 10 },
    axisLine: { lineStyle: { color: "#cbd5e1" } },
    axisTick: { show: false },
});

const leyenda = { bottom: 0, icon: "roundRect", itemWidth: 14, itemHeight: 4, textStyle: { fontSize: 11, color: "#475569" } };
const tooltipUSD = { trigger: "axis", valueFormatter: (v: number) => (v == null ? "—" : fmtUSD(v)) };

/** Área sombreada sobre los meses del horizonte seleccionado. */
const areaHorizonte = (meses: string[], horizonte: Horizonte, desde = 0) => ({
    silent: true,
    itemStyle: { color: "rgba(37,99,235,0.05)" },
    label: { show: true, position: "insideTop", color: "#64748b", fontSize: 10, formatter: "Horizonte" },
    data: [[{ xAxis: meses[desde] }, { xAxis: meses[Math.min(desde + MESES_HORIZONTE[horizonte], meses.length) - 1] }]],
});

/**
 * Saldo proyectado = saldo inicial + flujo neto acumulado mes a mes. La banda
 * acumula la varianza mensual (supone independencia entre meses).
 */
export const opcionSaldo = (p: ProyeccionDashboard, horizonte: Horizonte) => {
    const { senda, lo } = p.senda;
    const meses = ["Corte", ...p.senda.meses];
    const saldo: number[] = [p.totales.saldoInicial];
    const inferior: number[] = [p.totales.saldoInicial];
    const ancho: number[] = [0];
    let acumulado = p.totales.saldoInicial;
    let varianza = 0;
    senda.forEach((v, i) => {
        acumulado += v;
        varianza += Math.pow(v - lo[i], 2);
        const sd = Math.sqrt(varianza);
        saldo.push(acumulado);
        inferior.push(acumulado - sd);
        ancho.push(2 * sd);
    });
    return {
        grid: { left: 70, right: 20, top: 24, bottom: 46 },
        tooltip: tooltipUSD,
        legend: { ...leyenda, data: ["Saldo proyectado", "Banda 80%"] },
        xAxis: ejeX(meses),
        yAxis: ejeY(),
        series: [
            { name: "base", type: "line", data: inferior, stack: "banda", symbol: "none", lineStyle: { opacity: 0 }, tooltip: { show: false } },
            {
                name: "Banda 80%",
                type: "line",
                data: ancho,
                stack: "banda",
                symbol: "none",
                lineStyle: { opacity: 0 },
                areaStyle: { color: COLORES.azul, opacity: 0.13 },
                itemStyle: { color: "#bfdbfe" },
                tooltip: { show: false },
            },
            {
                name: "Saldo proyectado",
                type: "line",
                data: saldo,
                smooth: true,
                symbol: "circle",
                symbolSize: 5,
                lineStyle: { color: COLORES.azul, width: 2 },
                itemStyle: { color: COLORES.azul },
                markArea: areaHorizonte(meses, horizonte, 1),
                markLine: {
                    symbol: "none",
                    silent: true,
                    lineStyle: { color: "#94a3b8", type: "dashed" },
                    label: { formatter: "Saldo inicial", position: "insideEndTop", color: "#475569", fontSize: 10 },
                    data: [{ yAxis: p.totales.saldoInicial }],
                },
            },
        ],
    };
};

export const opcionNeto = (p: ProyeccionDashboard, horizonte: Horizonte) => ({
    grid: { left: 70, right: 20, top: 24, bottom: 46 },
    tooltip: tooltipUSD,
    legend: { ...leyenda, data: ["Flujo neto", "Límite inferior 80%", "Límite superior 80%"] },
    xAxis: ejeX(p.senda.meses, true),
    yAxis: ejeY(),
    series: [
        {
            name: "Flujo neto",
            type: "bar",
            barMaxWidth: 28,
            data: p.senda.senda.map((v) => ({
                value: v,
                itemStyle: { color: v >= 0 ? COLORES.verde : COLORES.rojo, borderRadius: v >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4] },
            })),
            markArea: areaHorizonte(p.senda.meses, horizonte),
        },
        { name: "Límite inferior 80%", type: "line", data: p.senda.lo, symbol: "none", lineStyle: { color: "#94a3b8", type: "dashed", width: 1 }, itemStyle: { color: "#94a3b8" } },
        { name: "Límite superior 80%", type: "line", data: p.senda.hi, symbol: "none", lineStyle: { color: "#94a3b8", type: "dotted", width: 1 }, itemStyle: { color: "#94a3b8" } },
    ],
});

/** Rubros del horizonte: entradas (+) y salidas (−), ordenados por magnitud. */
export const opcionRubros = (p: ProyeccionDashboard, horizonte: Horizonte) => {
    const rubros = [...p.proyeccion.rubros]
        .map((r) => ({ nombre: r.rubro, monto: (r.tipo === "E" ? 1 : -1) * intervalo(r, horizonte).proyeccion }))
        .sort((a, b) => Math.abs(b.monto) - Math.abs(a.monto));
    return {
        grid: { left: 210, right: 20, top: 8, bottom: 24 },
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v: number) => fmtUSD(v) },
        xAxis: { type: "value", axisLabel: { color: COLORES.eje, fontSize: 10, formatter: fmtCompacto }, splitLine: { lineStyle: { color: COLORES.grilla } } },
        yAxis: {
            type: "category",
            inverse: true,
            data: rubros.map((r) => r.nombre),
            axisLabel: { color: "#475569", fontSize: 10, width: 200, overflow: "truncate" },
            axisTick: { show: false },
            axisLine: { show: false },
        },
        series: [
            {
                type: "bar",
                barMaxWidth: 14,
                data: rubros.map((r) => ({
                    value: r.monto,
                    itemStyle: { color: r.monto >= 0 ? COLORES.verde : COLORES.rojo, borderRadius: r.monto >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4] },
                })),
            },
        ],
    };
};

/** Proyectado vs real por rubro (los de mayor error primero). */
export const opcionBacktest = (bt: BacktestVM) => {
    const rubros = bt.orden.slice(0, 10);
    return {
        grid: { left: 210, right: 20, top: 28, bottom: 24 },
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v: number) => fmtUSD(v) },
        legend: { top: 0, icon: "roundRect", itemWidth: 12, itemHeight: 8, textStyle: { fontSize: 11, color: "#475569" } },
        xAxis: { type: "value", axisLabel: { color: COLORES.eje, fontSize: 10, formatter: fmtCompacto }, splitLine: { lineStyle: { color: COLORES.grilla } } },
        yAxis: {
            type: "category",
            inverse: true,
            data: rubros.map((r) => r.rubro),
            axisLabel: { color: "#475569", fontSize: 10, width: 200, overflow: "truncate" },
            axisTick: { show: false },
        },
        series: [
            { name: "Proyectado", type: "bar", barMaxWidth: 10, data: rubros.map((r) => r.proyeccion), itemStyle: { color: COLORES.violeta, borderRadius: [0, 3, 3, 0] } },
            { name: "Real", type: "bar", barMaxWidth: 10, data: rubros.map((r) => r.real), itemStyle: { color: "#0f172a", borderRadius: [0, 3, 3, 0] } },
        ],
    };
};

const VISTAS = [
    { value: "saldo", label: <span><LineChartOutlined /> Saldo proyectado</span> },
    { value: "neto", label: <span><BarChartOutlined /> Flujo neto mensual</span> },
    { value: "rubros", label: <span><UnorderedListOutlined /> Rubros</span> },
    { value: "backtest", label: <span><AimOutlined /> Backtesting</span> },
];

const SUBTITULO: Record<Vista, string> = {
    saldo: "Saldo inicial más el flujo neto acumulado mes a mes, con banda de confianza del 80%",
    neto: "Flujo neto proyectado por mes (entradas − salidas) con su intervalo del 80%",
    rubros: "Proyección de cada rubro en el horizonte seleccionado: entradas (+) y salidas (−)",
    backtest: "Valor proyectado frente al realmente registrado, rubros con mayor error primero",
};

/** Gráfico principal: proyección estadística del flujo de caja. */
const GraficoLiquidez: React.FC<{ fuente: Fuente<ProyeccionDashboard>; horizonte: Horizonte }> = ({ fuente, horizonte }) => {
    const [vista, setVista] = useState<Vista>("saldo");
    const p = fuente.datos;

    const opcion = useMemo(() => {
        if (!p) return null;
        if (vista === "neto") return opcionNeto(p, horizonte);
        if (vista === "rubros") return opcionRubros(p, horizonte);
        if (vista === "backtest") return p.backtest ? opcionBacktest(p.backtest) : null;
        return opcionSaldo(p, horizonte);
    }, [vista, p, horizonte]);

    const alto = vista === "rubros" && p ? Math.max(320, p.proyeccion.rubros.length * 26 + 40) : 320;

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 min-w-0">
            <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-2">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <RiseOutlined className="text-blue-600" />
                        <b className="text-[14px] text-slate-800">Flujo de Caja Proyectado</b>
                        {p && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                Corte {p.proyeccion.corte} · {p.proyeccion.nCortes} cortes
                            </span>
                        )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{SUBTITULO[vista]}</div>
                </div>
                <Segmented size="small" value={vista} onChange={(v) => setVista(v as Vista)} options={VISTAS} />
            </div>

            {p && vista === "saldo" && (
                <div className="text-[11px] text-slate-500 mt-2">
                    Saldo inicial: <b className="text-slate-800">{fmtCompacto(p.totales.saldoInicial)}</b> · Flujo neto (
                    {p.proyeccion.etiquetas[horizonte]}):{" "}
                    <b className={p.totales.neto < 0 ? "text-rose-600" : "text-emerald-600"}>{fmtCompacto(p.totales.neto)}</b> · Saldo final
                    estimado: <b className="text-slate-800">{fmtCompacto(p.totales.saldoFinal)}</b>
                </div>
            )}

            {opcion ? (
                <GraficoECharts option={opcion} style={{ height: alto }} className="mt-1" />
            ) : (
                <div className="mt-2">
                    <SinDatos
                        alto={280}
                        motivo={
                            p && vista === "backtest"
                                ? "Este período todavía no tiene cierre real cargado para contrastar la proyección."
                                : fuente.motivo
                        }
                    />
                </div>
            )}
        </div>
    );
};

export default GraficoLiquidez;
