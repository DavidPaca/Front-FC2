import React, { useMemo } from "react";
import GraficoECharts from "./GraficoECharts";
import { COLORES } from "../../flujoCajaOperativoEstadistico/utils/flujoEstadistico";

interface Props {
    /** Serie histórica reciente del rubro. */
    historico: number[];
    /** Proyección del período, que se dibuja punteada al final. */
    proyeccion: number;
    ancho?: number;
    alto?: number;
}

/**
 * Sparkline de una fila de la tabla: histórico en gris y el salto a la
 * proyección en línea punteada azul. Sin ejes, grilla ni tooltip.
 */
const SparklineRubro: React.FC<Props> = ({ historico, proyeccion, ancho = 104, alto = 28 }) => {
    const option = useMemo(() => {
        const n = historico.length;
        // El tramo proyectado arranca en el último punto real para que ambas
        // series queden empalmadas; solo el extremo proyectado lleva marcador.
        const tramoProyectado = [
            ...Array(n - 1).fill(null),
            { value: historico[n - 1], symbol: "none" },
            { value: proyeccion, symbol: "circle", symbolSize: 5 },
        ];

        return {
            animation: false,
            grid: { left: 1, right: 3, top: 3, bottom: 2 },
            xAxis: {
                type: "category" as const,
                data: Array.from({ length: n + 1 }, (_, i) => i),
                show: false,
                boundaryGap: false,
            },
            yAxis: { type: "value" as const, show: false, scale: true },
            series: [
                {
                    type: "line" as const,
                    data: historico,
                    symbol: "none" as const,
                    silent: true,
                    lineStyle: { color: "#9aa7b8", width: 1.3 },
                },
                {
                    type: "line" as const,
                    data: tramoProyectado,
                    symbol: "circle" as const,
                    symbolSize: 5,
                    showSymbol: true,
                    silent: true,
                    connectNulls: false,
                    itemStyle: { color: COLORES.neutro },
                    lineStyle: { color: COLORES.neutro, width: 1.6, type: "dashed" as const },
                },
            ],
        };
    }, [historico, proyeccion]);

    if (!historico?.length) return null;

    return <GraficoECharts option={option} style={{ width: ancho, height: alto }} />;
};

export default SparklineRubro;
