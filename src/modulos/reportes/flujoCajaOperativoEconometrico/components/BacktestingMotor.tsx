import React, { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import { MotorFCProyeccionDTO } from "../../../../types/motorFC";
import { ContrasteRubro, backtest, dec, decSigno, fechaCorta, porcentaje, usd, usdSigno } from "../utils/econometrico";
import { BarrasH, COLOR, Cifra, Cifras, Encabezado, Estado, Panel, tono } from "./ui";

/** Error / σ por rubro; la franja es el intervalo al 80% (±1,28σ). */
const Desviaciones: React.FC<{ filas: ContrasteRubro[] }> = ({ filas }) => {
    const opcion = useMemo(() => {
        const lim = Math.max(2, ...filas.map((f) => Math.abs(f.z))) * 1.08;
        const color = (z: number) => (Math.abs(z) > 1.28 ? COLOR.neg : COLOR.acento);
        return {
            grid: { left: 190, right: 50, top: 8, bottom: 24 },
            tooltip: {
                trigger: "item" as const,
                formatter: (p: { dataIndex: number }) => {
                    const f = filas[p.dataIndex];
                    return `<b>${f.rubro}</b><br/>Error: ${usdSigno(f.error)}<br/>Error / σ: ${decSigno(f.z)}`;
                },
            },
            xAxis: {
                type: "value" as const,
                min: -lim,
                max: lim,
                axisLabel: { show: false },
                axisTick: { show: false },
                splitLine: { show: false },
            },
            yAxis: {
                type: "category" as const,
                inverse: true,
                data: filas.map((f) => f.rubro),
                axisTick: { show: false },
                axisLine: { show: false },
                axisLabel: { fontSize: 10, color: "#1e293b", width: 180, overflow: "truncate" as const },
            },
            series: [
                {
                    type: "bar" as const,
                    barWidth: 2,
                    data: filas.map((f) => ({ value: f.z, itemStyle: { color: color(f.z) } })),
                    markArea: { silent: true, itemStyle: { color: "#f1f6f3" }, data: [[{ xAxis: -1.28 }, { xAxis: 1.28 }]] },
                    markLine: {
                        silent: true,
                        symbol: "none",
                        label: {
                            show: true,
                            // El eje de rubros está invertido: "end" queda abajo
                            position: "end" as const,
                            fontSize: 9,
                            color: "#64748b",
                            formatter: (p: { value: number }) => (p.value === 0 ? "0" : `${p.value > 0 ? "+" : "−"}1.28σ`),
                        },
                        data: [{ xAxis: -1.28 }, { xAxis: 0 }, { xAxis: 1.28 }],
                        lineStyle: { color: "#b9d4c4", type: "solid" as const },
                    },
                },
                {
                    type: "scatter" as const,
                    symbolSize: 7,
                    data: filas.map((f) => ({
                        value: f.z,
                        itemStyle: { color: color(f.z) },
                        label: { position: f.z >= 0 ? ("right" as const) : ("left" as const), color: Math.abs(f.z) > 1.28 ? COLOR.neg : "#64748b" },
                    })),
                    label: { show: true, fontSize: 9, formatter: (p: { value: number }) => decSigno(p.value) },
                },
            ],
        };
    }, [filas]);

    return <ReactECharts option={opcion} style={{ height: filas.length * 24 + 40 }} notMerge />;
};

interface Props {
    proyeccion: MotorFCProyeccionDTO;
    /** Proyección mensual desde el corte siguiente: su último real es lo registrado. */
    siguiente: MotorFCProyeccionDTO;
}

const BacktestingMotor: React.FC<Props> = ({ proyeccion, siguiente }) => {
    const bt = useMemo(() => backtest(proyeccion, siguiente), [proyeccion, siguiente]);
    const mes = proyeccion.corrida.periodoProyectado;
    const saldoIni = proyeccion.saldoInicial ?? 0;
    const saldoReal = siguiente.saldoInicial;
    const saldoEst = saldoIni + bt.netoP;
    const errSaldo = saldoReal != null ? saldoReal - saldoEst : null;
    const fuera = saldoReal != null ? saldoReal - saldoIni - bt.netoR : null;
    const cobertura = bt.n ? bt.dentro / bt.n : 0;
    const top2 = (bt.orden[0]?.parte ?? 0) + (bt.orden[1]?.parte ?? 0);

    return (
        <div className="space-y-2">
            <Encabezado
                titulo="Backtesting"
                sub={`Flujo proyectado operativo · proyectado contra realizado · ${mes}`}
                meta={[
                    ["Proyectado con datos hasta", fechaCorta(proyeccion.corrida.fechaCorte)],
                    ["Contraste", `B11 de ${mes}`],
                ]}
            />

            <Cifras>
                <Cifra
                    et="Flujo neto proyectado"
                    v={<span className={tono(bt.netoP)}>{usdSigno(bt.netoP)}</span>}
                    d={`Con datos hasta ${fechaCorta(proyeccion.corrida.fechaCorte)}`}
                />
                <Cifra et="Flujo neto real" v={<span className={tono(bt.netoR)}>{usdSigno(bt.netoR)}</span>} d={`B11 de ${mes}`} />
                <Cifra et="Error del flujo neto" v={usdSigno(bt.errNeto)} d={bt.bruto ? `${porcentaje(Math.abs(bt.errNeto) / bt.bruto, 2)} del flujo bruto` : undefined} />
                <Cifra
                    et="Cobertura del intervalo 80%"
                    v={
                        <span className={cobertura >= 0.8 ? "econ-pos" : "econ-neg"}>
                            {bt.dentro} de {bt.n}
                        </span>
                    }
                    d={`${porcentaje(cobertura)} observado; 80% esperado`}
                />
                <Cifra et="Desviación media" v={`${dec(bt.zAbs)} σ`} d="Calibrado sería 0.80 σ" />
            </Cifras>

            <Cifras columnas={4}>
                <Cifra et="Saldo final estimado" v={usd(saldoEst)} d="Saldo inicial más flujo neto proyectado" />
                <Cifra et="Saldo final real (cuenta 11)" v={usd(saldoReal)} d={`B11 de ${mes}`} />
                <Cifra
                    et="Error sobre el saldo final"
                    v={errSaldo == null ? "—" : usdSigno(errSaldo)}
                    d={errSaldo != null && saldoReal ? `${porcentaje(Math.abs(errSaldo) / saldoReal, 1)} del saldo real` : undefined}
                />
                <Cifra
                    et="Movimientos fuera del flujo operativo"
                    v={fuera == null ? "—" : usdSigno(fuera)}
                    d="Inversiones, cuentas por cobrar y otros no proyectados"
                />
            </Cifras>

            <Panel titulo={`Contraste por rubro: ${mes}`} sub="Ordenado por error absoluto dentro de cada grupo" sinRelleno>
                <table className="econ-dat">
                    <thead>
                        <tr>
                            <th className="izq">Rubro</th>
                            <th>Proyectado</th>
                            <th>Real</th>
                            <th>Error</th>
                            <th title="Error dividido por la desviación estándar implícita en el intervalo">Error / σ</th>
                            <th className="izq">Intervalo 80%</th>
                            <th className="izq">Confianza previa</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(["ENTRADA", "SALIDA"] as const).map((t) => (
                            <React.Fragment key={t}>
                                <tr className="grp">
                                    <td colSpan={7}>{t === "ENTRADA" ? "Entradas de efectivo" : "Salidas de efectivo"}</td>
                                </tr>
                                {bt.orden
                                    .filter((x) => x.tipo === t)
                                    .map((x) => (
                                        <tr key={x.rubro}>
                                            <td className="concepto">
                                                {x.rubro}
                                                <span className="cod">{x.cuentas}</span>
                                            </td>
                                            <td>{usd(x.proyectado)}</td>
                                            <td>{usd(x.real)}</td>
                                            <td className={Math.abs(x.z) > 1.28 ? "econ-neg" : ""}>{usdSigno(x.error)}</td>
                                            <td className="econ-t3">{decSigno(x.z)}</td>
                                            <td className="izq">{x.dentro ? <Estado nivel="ok">Dentro</Estado> : <Estado nivel="mal">Fuera</Estado>}</td>
                                            <td className="izq">
                                                <Estado nivel={x.confianza} titulo={x.confianzaMotivo}>
                                                    {x.confianza}
                                                </Estado>
                                            </td>
                                        </tr>
                                    ))}
                                <tr className="sub">
                                    <td className="concepto">Total {t === "ENTRADA" ? "entradas" : "salidas"}</td>
                                    <td>{usd(t === "ENTRADA" ? bt.entP : bt.salP)}</td>
                                    <td>{usd(t === "ENTRADA" ? bt.entR : bt.salR)}</td>
                                    <td>{usdSigno(t === "ENTRADA" ? bt.entR - bt.entP : bt.salR - bt.salP)}</td>
                                    <td colSpan={3} />
                                </tr>
                            </React.Fragment>
                        ))}
                        <tr className="tot">
                            <td className="concepto">Flujo neto</td>
                            <td>{usdSigno(bt.netoP)}</td>
                            <td>{usdSigno(bt.netoR)}</td>
                            <td>{usdSigno(bt.errNeto)}</td>
                            <td colSpan={3} />
                        </tr>
                    </tbody>
                </table>
            </Panel>

            <div className="grid gap-2 xl:grid-cols-2">
                <Panel
                    titulo="Desviación normalizada por rubro"
                    sub="Error / σ; la franja es el intervalo al 80%"
                    nota={
                        <p className="m-0">
                            La desviación media absoluta fue {dec(bt.zAbs)} σ; con intervalos bien calibrados sería cercana a 0.80 σ.{" "}
                            {bt.zAbs < 0.8
                                ? `Los intervalos resultaron más anchos de lo necesario, en un factor cercano a ${dec(0.8 / (bt.zAbs || 1), 1)}.`
                                : "Los intervalos resultaron estrechos para lo que ocurrió."}
                        </p>
                    }
                >
                    <Desviaciones filas={bt.orden} />
                </Panel>
                <Panel
                    titulo="Contribución al error"
                    sub="Sobre la suma de errores absolutos"
                    nota={
                        bt.orden.length >= 2 && (
                            <p className="m-0">
                                {bt.orden[0].rubro} y {bt.orden[1].rubro} explican {porcentaje(top2)} del error. Mejorar esos dos rubros rinde
                                más que ajustar el resto.
                            </p>
                        )
                    }
                >
                    <BarrasH
                        filas={bt.orden.slice(0, 8).map((x) => ({
                            n: x.rubro,
                            v: x.abs,
                            parte: x.parte,
                            color: x.parte > 0.15 ? COLOR.neg : x.parte > 0.05 ? COLOR.aviso : COLOR.acento,
                        }))}
                        fmt={(f) => `${usd(f.v)} · ${porcentaje(f.parte ?? 0)}`}
                    />
                </Panel>
            </div>

            <Panel
                titulo="Efecto de compensación"
                sub="Por qué el error del total no mide la precisión del modelo"
                nota={
                    <>
                        <p className="m-0">
                            {(bt.compensa ?? 0) >= 3
                                ? "Los errores de los rubros se cancelaron en buena medida. Una parte es estructural (el socio que pasa fondos de la vista al plazo mueve ambos rubros en sentido contrario) y otra es azar."
                                : "Esta vez los errores no se compensaron: se sumaron en la misma dirección y el error del neto se acerca a la suma de errores por rubro."}
                        </p>
                        <p className="m-0">
                            La medida de precisión que conviene presentar a la unidad de riesgos es el error por rubro y la cobertura del intervalo,
                            no el error del total.
                        </p>
                    </>
                }
            >
                <dl className="grid grid-cols-2 md:grid-cols-4 gap-2 m-0">
                    {[
                        ["Suma de errores absolutos", usd(bt.totalAbs)],
                        ["Error del neto agregado", usd(Math.abs(bt.errNeto))],
                        ["Factor de compensación", bt.compensa == null ? "—" : `${dec(bt.compensa, 1)} ×`],
                        ["Signo acertado", `${bt.signo} de ${bt.n} rubros`],
                    ].map(([k, v]) => (
                        <div key={k}>
                            <dt className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{k}</dt>
                            <dd className="m-0 text-[12px] font-semibold text-slate-800">{v}</dd>
                        </div>
                    ))}
                </dl>
            </Panel>
        </div>
    );
};

export default BacktestingMotor;
