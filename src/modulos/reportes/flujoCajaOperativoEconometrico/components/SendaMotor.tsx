import React, { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import { MotorFCProyeccionDTO } from "../../../../types/motorFC";
import { mesesDesde, millones, sendaNeta, usd, usdSigno } from "../utils/econometrico";
import { COLOR } from "./ui";

const SendaMotor: React.FC<{ proyeccion: MotorFCProyeccionDTO }> = ({ proyeccion }) => {
    const opcion = useMemo(() => {
        const s = sendaNeta(proyeccion.rubros);
        const etiquetas = mesesDesde(proyeccion.corrida.fechaCorte, s.neto.length);
        return {
            tooltip: {
                trigger: "axis" as const,
                formatter: (params: { dataIndex: number }[]) => {
                    const i = params[0]?.dataIndex ?? 0;
                    return [
                        `<b>${etiquetas[i]}</b>`,
                        `Flujo neto: <b>${usdSigno(s.neto[i])}</b>`,
                        `Intervalo 80%: ${usd(s.lo[i])} a ${usd(s.hi[i])}`,
                        `Entradas: ${usd(s.entradas[i])} · Salidas: ${usd(s.salidas[i])}`,
                    ].join("<br/>");
                },
            },
            grid: { left: 55, right: 16, top: 12, bottom: 25 },
            xAxis: { type: "category" as const, data: etiquetas, boundaryGap: false, axisLabel: { fontSize: 9, color: "#64748b" } },
            yAxis: {
                type: "value" as const,
                axisLabel: { fontSize: 9, color: "#64748b", formatter: (v: number) => millones(v) },
                splitLine: { lineStyle: { color: "#eceef2" } },
            },
            series: [
                // Banda del 80%: base invisible + alto apilado. stackStrategy "all": el neto puede ser negativo
                { name: "lo", type: "line" as const, data: s.lo, stack: "banda", stackStrategy: "all", lineStyle: { opacity: 0 }, symbol: "none", tooltip: { show: false } },
                {
                    name: "banda",
                    type: "line" as const,
                    data: s.hi.map((h, i) => h - s.lo[i]),
                    stack: "banda",
                    stackStrategy: "all",
                    lineStyle: { opacity: 0 },
                    symbol: "none",
                    areaStyle: { color: COLOR.acento, opacity: 0.12 },
                },
                {
                    name: "Flujo neto",
                    type: "line" as const,
                    data: s.neto.map((v) => ({ value: v, itemStyle: { color: "#fff", borderColor: v >= 0 ? COLOR.pos : COLOR.neg, borderWidth: 1.8 } })),
                    symbol: "circle",
                    symbolSize: 7,
                    lineStyle: { color: COLOR.acento, width: 1.8 },
                    markLine: { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: "#c4cad3", type: "solid" as const }, data: [{ yAxis: 0 }] },
                },
            ],
        };
    }, [proyeccion]);

    return <ReactECharts option={opcion} style={{ height: 230 }} notMerge />;
};

export default SendaMotor;
