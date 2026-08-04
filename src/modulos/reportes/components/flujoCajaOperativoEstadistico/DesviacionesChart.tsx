import React, { useMemo } from "react";
import GraficoECharts from "./GraficoECharts";
import { BacktestRubroVM } from "../../../../types/flujoCajaOperativoEstadistico";
import { COLORES, fUSD } from "../../flujoCajaOperativoEstadistico/utils/flujoEstadistico";

interface Props {
    filas: BacktestRubroVM[];
}

/** Borde del intervalo al 80% en desviaciones estándar. */
const LIMITE_80 = 1.28;

/**
 * Desviación normalizada por rubro: error dividido por la sigma del
 * intervalo. La franja verde marca el intervalo al 80%; todo lo que cae
 * fuera de ±1,28σ es un rubro que el modelo no acotó bien.
 */
const DesviacionesChart: React.FC<Props> = ({ filas }) => {
    const option = useMemo(() => {
        // ECharts dibuja el eje de categorías de abajo hacia arriba: se
        // invierte para que el mayor error quede arriba, como en la tabla.
        const datos = [...filas].reverse();
        // Holgura extra a los lados: la cifra de cada barra se dibuja fuera de
        // su extremo y necesita espacio para no chocar con el borde ni con los
        // nombres de rubro.
        const limite = Math.max(2, ...datos.map((f) => Math.abs(f.z))) * 1.3;

        return {
            grid: { left: 200, right: 46, top: 20, bottom: 26 },
            tooltip: {
                trigger: "item" as const,
                formatter: (p: { dataIndex: number }) => {
                    const f = datos[p.dataIndex];
                    return `<b>${f.rubro}</b><br/>Desviación: <b>${f.z >= 0 ? "+" : ""}${f.z.toFixed(2)}σ</b><br/>
                            Error: ${fUSD(f.error, true)}<br/>
                            <span style="color:${COLORES.textoTenue}">${f.dentro ? "Dentro" : "Fuera"} del intervalo 80%</span>`;
                },
            },
            xAxis: {
                type: "value" as const,
                min: -limite,
                max: limite,
                axisLine: { show: false },
                axisTick: { show: false },
                splitLine: { show: false },
                axisLabel: {
                    fontSize: 8.5,
                    color: COLORES.textoTenue,
                    formatter: (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}σ`,
                },
            },
            yAxis: {
                type: "category" as const,
                data: datos.map((f) => f.rubro),
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    fontSize: 9.5,
                    color: COLORES.texto,
                    width: 190,
                    overflow: "truncate" as const,
                },
            },
            series: [
                {
                    type: "bar" as const,
                    // La cifra se ancla al extremo de cada barra —a la derecha
                    // las positivas, a la izquierda las negativas— y toma el
                    // color de la propia barra para leerse de un vistazo.
                    data: datos.map((f) => {
                        const color =
                            Math.abs(f.z) > LIMITE_80 ? COLORES.salida : f.z >= 0 ? COLORES.entrada : COLORES.neutro;
                        return {
                            value: f.z,
                            itemStyle: { color, opacity: 0.85, borderRadius: 3 },
                            label: { position: f.z >= 0 ? ("right" as const) : ("left" as const), color },
                        };
                    }),
                    barWidth: 7,
                    label: {
                        show: true,
                        distance: 6,
                        formatter: ({ value }: { value: number }) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}σ`,
                        fontSize: 10,
                        fontWeight: 700,
                    },
                    markArea: {
                        silent: true,
                        itemStyle: { color: COLORES.entrada, opacity: 0.06 },
                        data: [[{ xAxis: -LIMITE_80 }, { xAxis: LIMITE_80 }]],
                    },
                    markLine: {
                        silent: true,
                        symbol: "none" as const,
                        lineStyle: { color: COLORES.alerta, width: 1, type: "dashed" as const },
                        label: {
                            fontSize: 8.5,
                            color: COLORES.alerta,
                            formatter: (p: { value: number }) => `${p.value > 0 ? "+" : ""}${p.value}σ`,
                        },
                        data: [
                            // Eje de referencia: el cero desde donde arrancan
                            // todas las barras.
                            {
                                xAxis: 0,
                                lineStyle: { color: "#94a3b8", width: 1.5, type: "solid" as const },
                                label: { show: false },
                            },
                            { xAxis: -LIMITE_80 },
                            { xAxis: LIMITE_80 },
                        ],
                    },
                },
            ],
        };
    }, [filas]);

    if (!filas.length) return null;

    return <GraficoECharts option={option} style={{ height: 30 * filas.length + 46 }} />;
};

export default DesviacionesChart;
