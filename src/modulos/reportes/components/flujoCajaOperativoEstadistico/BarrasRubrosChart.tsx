import React, { useMemo } from "react";
import GraficoECharts from "./GraficoECharts";
import { Horizonte, RubroProyeccionDTO } from "../../../../types/flujoCajaOperativoEstadistico";
import { COLORES, fUSD, intervalo, ordenarPorMagnitud } from "../../flujoCajaOperativoEstadistico/utils/flujoEstadistico";

interface Props {
    rubros: RubroProyeccionDTO[];
    horizonte: Horizonte;
    color: string;
}

/**
 * Ranking de rubros por magnitud proyectada (principales entradas o salidas).
 * Mismo molde de barra horizontal que usa el reporte de Flujo de Caja Operativo.
 */
const BarrasRubrosChart: React.FC<Props> = ({ rubros, horizonte, color }) => {
    const option = useMemo(() => {
        // Se invierte porque el eje de categorías de ECharts crece hacia arriba.
        const datos = ordenarPorMagnitud(rubros, horizonte).reverse();

        return {
            grid: { left: 122, right: 78, top: 6, bottom: 6 },
            tooltip: {
                trigger: "axis" as const,
                axisPointer: { type: "shadow" as const },
                formatter: (params: { name: string; value: number }[]) =>
                    `${params[0].name}: <b>${fUSD(params[0].value)}</b>`,
            },
            xAxis: { type: "value" as const, show: false },
            yAxis: {
                type: "category" as const,
                data: datos.map((r) => r.rubro),
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    fontSize: 9,
                    color: COLORES.textoTenue,
                    fontWeight: 500,
                    width: 114,
                    overflow: "truncate" as const,
                },
            },
            series: [
                {
                    type: "bar" as const,
                    data: datos.map((r) => ({
                        value: Math.abs(intervalo(r, horizonte).proyeccion),
                        itemStyle: { color, borderRadius: [0, 4, 4, 0] },
                    })),
                    barWidth: 8,
                    label: {
                        show: true,
                        position: "right" as const,
                        formatter: ({ value }: { value: number }) => fUSD(value),
                        fontSize: 9,
                        color: COLORES.textoTenue,
                    },
                },
            ],
        };
    }, [rubros, horizonte, color]);

    if (!rubros.length) return null;

    return <GraficoECharts option={option} style={{ height: 24 * rubros.length + 12 }} />;
};

export default BarrasRubrosChart;
