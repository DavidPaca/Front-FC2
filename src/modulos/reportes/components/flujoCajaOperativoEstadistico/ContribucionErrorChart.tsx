import React, { useMemo } from "react";
import GraficoECharts from "./GraficoECharts";
import { BacktestRubroVM } from "../../../../types/flujoCajaOperativoEstadistico";
import { COLORES, fUSD } from "../../flujoCajaOperativoEstadistico/utils/flujoEstadistico";

interface Props {
    filas: BacktestRubroVM[];
}

/**
 * Contribución de cada rubro al error absoluto acumulado del período.
 * El color escala con el peso: rojo por encima del 15%, ámbar sobre el 5%.
 */
const ContribucionErrorChart: React.FC<Props> = ({ filas }) => {
    const option = useMemo(() => {
        const datos = [...filas].reverse();

        return {
            grid: { left: 158, right: 96, top: 8, bottom: 8 },
            tooltip: {
                trigger: "item" as const,
                formatter: (p: { dataIndex: number }) => {
                    const f = datos[p.dataIndex];
                    return `<b>${f.rubro}</b><br/>Error absoluto: <b>${fUSD(f.abs)}</b><br/>
                            Contribución: <b>${f.pct.toFixed(1)}%</b>`;
                },
            },
            xAxis: { type: "value" as const, show: false },
            yAxis: {
                type: "category" as const,
                data: datos.map((f) => f.rubro),
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    fontSize: 9.5,
                    color: COLORES.textoTenue,
                    width: 148,
                    overflow: "truncate" as const,
                },
            },
            series: [
                {
                    type: "bar" as const,
                    data: datos.map((f) => ({
                        value: f.abs,
                        itemStyle: {
                            color: f.pct > 15 ? COLORES.salida : f.pct > 5 ? COLORES.alerta : COLORES.neutro,
                            borderRadius: [0, 4, 4, 0],
                        },
                    })),
                    barWidth: 9,
                    label: {
                        show: true,
                        position: "right" as const,
                        formatter: (p: { dataIndex: number; value: number }) =>
                            `${fUSD(p.value)}  ${datos[p.dataIndex].pct.toFixed(1)}%`,
                        fontSize: 9.5,
                        color: COLORES.textoTenue,
                    },
                },
            ],
        };
    }, [filas]);

    if (!filas.length) return null;

    return <GraficoECharts option={option} style={{ height: 26 * filas.length + 16 }} />;
};

export default ContribucionErrorChart;
