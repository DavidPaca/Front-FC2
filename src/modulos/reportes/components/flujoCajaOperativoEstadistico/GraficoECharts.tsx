import React, { useEffect, useRef } from "react";
import ReactECharts from "echarts-for-react";

interface Props {
    option: Record<string, unknown>;
    style?: React.CSSProperties;
    className?: string;
}

/**
 * Envoltura de ReactECharts que redimensiona el lienzo cuando cambia el ancho
 * de su contenedor.
 *
 * `echarts-for-react` trae su propio detector, pero no reacciona en todos los
 * escenarios (paneles montados mientras están ocultos, colapso de la barra
 * lateral). Un lienzo que conserva el tamaño anterior se desborda de su
 * tarjeta en pantallas pequeñas, así que se observa el contenedor a mano.
 */
const GraficoECharts: React.FC<Props> = ({ option, style, className }) => {
    const contenedor = useRef<HTMLDivElement>(null);
    const grafico = useRef<ReactECharts>(null);

    useEffect(() => {
        const nodo = contenedor.current;
        if (!nodo || typeof ResizeObserver === "undefined") return;

        const observador = new ResizeObserver(() => {
            grafico.current?.getEchartsInstance()?.resize();
        });
        observador.observe(nodo);
        return () => observador.disconnect();
    }, []);

    return (
        <div ref={contenedor} className={className}>
            <ReactECharts ref={grafico} option={option} style={style} notMerge />
        </div>
    );
};

export default GraficoECharts;
