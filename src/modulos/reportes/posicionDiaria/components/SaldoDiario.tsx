import React, { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import { MotorFCProyeccionDiariaDTO } from "../../../../types/motorFC";
import { millones, usd, usdSigno } from "../../flujoCajaOperativoEconometrico/utils/econometrico";
import { COLOR } from "../../flujoCajaOperativoEconometrico/components/ui";
import { fDiaMes, gruposDe } from "../utils/diaria";

/** Saldo real de la cuenta 11 antes del corte y proyectado después, con los horizontes sombreados. */
const SaldoDiario: React.FC<{ D: MotorFCProyeccionDiariaDTO }> = ({ D }) => {
    const opcion = useMemo(() => {
        const H = D.historia;
        const nh = H.fechas.length;
        // Sin historia, el corte encabeza el eje para que la proyección parta de su saldo
        const fechas = nh ? [...H.fechas, ...D.fechas] : [D.corte, ...D.fechas];
        const off = nh || 1;
        const real = nh ? [...H.saldo, ...D.fechas.map(() => null)] : [];
        const proyectado = [...new Array(off - 1).fill(null), D.saldoInicial, ...D.saldo.diario];

        const grupos = gruposDe(D.tramos);
        const franja = (g: string) => {
            const ts = D.tramos.filter((t) => t.grupo === g);
            return [{ xAxis: off + ts[0].desde - 1 }, { xAxis: off + ts[ts.length - 1].hasta - 1 }];
        };
        // Se sombrean el primero y el tercero: alternados, los cuatro horizontes se distinguen
        const franjas = [grupos[0], grupos[2]].filter(Boolean).map(franja);

        const ops = D.operacionesProgramadas
            .map((o) => ({ o, i: D.fechas.indexOf(o.fecha) }))
            .filter((x) => x.i >= 0)
            .map(({ o, i }) => ({
                value: [off + i, D.saldo.diario[i]],
                texto: `${fDiaMes(o.fecha)}: ${o.descripcion || o.rubro} ${usdSigno(o.monto)}`,
            }));

        return {
            tooltip: {
                trigger: "axis" as const,
                formatter: (params: { dataIndex: number; seriesName: string; value: number | null }[]) => {
                    const i = params[0]?.dataIndex ?? 0;
                    const lineas = [`<b>${fDiaMes(fechas[i])}</b>`];
                    params.forEach((p) => {
                        const v = Array.isArray(p.value) ? p.value[1] : p.value;
                        if (v != null && p.seriesName !== "Operación") lineas.push(`${p.seriesName}: <b>${usd(v)}</b>`);
                    });
                    const op = ops.find((x) => x.value[0] === i);
                    if (op) lineas.push(op.texto);
                    return lineas.join("<br/>");
                },
            },
            grid: { left: 55, right: 16, top: 14, bottom: 25 },
            xAxis: {
                type: "category" as const,
                data: fechas.map(fDiaMes),
                boundaryGap: false,
                axisLabel: { fontSize: 9, color: "#64748b", interval: 9 },
            },
            yAxis: {
                type: "value" as const,
                scale: true,
                axisLabel: { fontSize: 9, color: "#64748b", formatter: (v: number) => millones(v) },
                splitLine: { lineStyle: { color: "#eceef2" } },
            },
            series: [
                ...(nh
                    ? [{ name: "Real", type: "line" as const, data: real, symbol: "none", lineStyle: { color: COLOR.historia, width: 1.5 } }]
                    : []),
                {
                    name: "Proyectado",
                    type: "line" as const,
                    data: proyectado,
                    symbol: "none",
                    lineStyle: { color: COLOR.acento, width: 1.8 },
                    markArea: { silent: true, itemStyle: { color: "#f1f5f9" }, data: franjas },
                    markLine: D.colchon
                        ? {
                              silent: true,
                              symbol: "none",
                              lineStyle: { color: COLOR.neg, type: "dashed" as const },
                              label: { position: "insideEndTop" as const, fontSize: 9, color: COLOR.neg, formatter: `Colchón ${millones(D.colchon.valor, 2)}` },
                              data: [{ yAxis: D.colchon.valor }],
                          }
                        : undefined,
                },
                ...(ops.length
                    ? [
                          {
                              name: "Operación",
                              type: "scatter" as const,
                              data: ops.map((x) => x.value),
                              symbolSize: 8,
                              itemStyle: { color: "#fff", borderColor: COLOR.aviso, borderWidth: 1.8 },
                              tooltip: { show: false },
                          },
                      ]
                    : []),
            ],
        };
    }, [D]);

    return <ReactECharts option={opcion} style={{ height: 260 }} notMerge />;
};

export default SaldoDiario;
