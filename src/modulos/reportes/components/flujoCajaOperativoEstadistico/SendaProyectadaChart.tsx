import React, { useMemo } from "react";
import GraficoECharts from "./GraficoECharts";
import { SendaAgregadaVM } from "../../../../types/flujoCajaOperativoEstadistico";
import { COLORES, fMillones, fUSD } from "../../flujoCajaOperativoEstadistico/utils/flujoEstadistico";

interface Props {
    data: SendaAgregadaVM;
    height?: number;
}

/**
 * Gráfico de abanico: senda del flujo neto con la banda del intervalo al 80%.
 *
 * La banda se dibuja con dos series apiladas (la inferior invisible y la
 * superior con área), forzando `stackStrategy: "all"` para que el apilado
 * funcione aunque el límite inferior sea negativo.
 */
const SendaProyectadaChart: React.FC<Props> = ({ data, height = 260 }) => {
    const option = useMemo(() => {
        const { senda, lo, hi, meses } = data;

        return {
            grid: { left: 58, right: 18, top: 16, bottom: 26 },
            tooltip: {
                trigger: "axis" as const,
                axisPointer: { type: "line" as const },
                formatter: (params: any[]) => {
                    const i = params[0]?.dataIndex ?? 0;
                    return `<b>${meses[i]}</b><br/>Flujo neto: <b>${fUSD(senda[i])}</b><br/>
                            <span style="color:${COLORES.textoTenue}">Intervalo 80%: ${fUSD(lo[i])} … ${fUSD(hi[i])}</span>`;
                },
            },
            xAxis: {
                type: "category" as const,
                data: meses,
                boundaryGap: false,
                axisLine: { lineStyle: { color: "#dde3ed" } },
                axisTick: { show: false },
                axisLabel: { fontSize: 9, color: COLORES.textoTenue, interval: 1 },
            },
            yAxis: {
                type: "value" as const,
                axisLine: { show: false },
                axisTick: { show: false },
                splitLine: { lineStyle: { color: COLORES.grilla } },
                axisLabel: {
                    fontSize: 9,
                    color: COLORES.textoTenue,
                    formatter: (v: number) => fMillones(v),
                },
            },
            series: [
                {
                    // Piso de la banda: invisible, solo sostiene el apilado.
                    name: "lo80",
                    type: "line" as const,
                    data: lo,
                    stack: "banda",
                    stackStrategy: "all" as const,
                    symbol: "none" as const,
                    lineStyle: { opacity: 0 },
                    silent: true,
                    z: 1,
                },
                {
                    // Alto de la banda expresado como diferencia sobre el piso.
                    name: "banda80",
                    type: "line" as const,
                    data: hi.map((v, i) => v - lo[i]),
                    stack: "banda",
                    stackStrategy: "all" as const,
                    symbol: "none" as const,
                    lineStyle: { opacity: 0 },
                    areaStyle: { color: COLORES.neutro, opacity: 0.13 },
                    silent: true,
                    z: 1,
                },
                {
                    name: "Flujo neto",
                    type: "line" as const,
                    data: senda,
                    symbol: "circle" as const,
                    symbolSize: 6,
                    lineStyle: { color: COLORES.neutro, width: 2.2 },
                    itemStyle: {
                        color: (p: { value: number }) => (p.value >= 0 ? COLORES.entrada : COLORES.salida),
                    },
                    z: 3,
                    markLine: {
                        silent: true,
                        symbol: "none" as const,
                        label: { show: false },
                        lineStyle: { color: "#9aa7b8", width: 1.2, type: "dashed" as const },
                        data: [{ yAxis: 0 }],
                    },
                },
            ],
        };
    }, [data]);

    if (!data.senda.length) {
        return (
            <div className="flex items-center justify-center text-[10px] text-slate-400" style={{ height }}>
                Sin senda proyectada disponible
            </div>
        );
    }

    return <GraficoECharts option={option} style={{ height }} />;
};

export default SendaProyectadaChart;
