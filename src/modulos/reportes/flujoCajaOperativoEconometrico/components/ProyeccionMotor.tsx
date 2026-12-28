import React from "react";
import { Alert } from "antd";
import { MotorFCProyeccionDTO, MotorFCRubroProyectadoDTO } from "../../../../types/motorFC";
import { capitalizar, dec, fechaCorta, nombreModelo, porcentaje, rubrosPorMonto, usd, usdSigno } from "../utils/econometrico";
import SendaMotor from "./SendaMotor";
import { BarrasH, COLOR, Chispa, Cifra, Cifras, Encabezado, Estado, Panel, tono } from "./ui";

interface Props {
    proyeccion: MotorFCProyeccionDTO;
    /** Meses que suma el horizonte pedido (1, 3 o 12). */
    meses: number;
}

const Filas: React.FC<{ lista: MotorFCRubroProyectadoDTO[]; meses: number }> = ({ lista, meses }) => (
    <>
        {lista.map((r) => (
            <tr key={r.rubro}>
                <td className="concepto">
                    {r.rubro}
                    <span className="cod">{r.cuentas}</span>
                </td>
                <td className="izq">
                    <Chispa historia={r.historia} proyeccion={r.proyeccion.punto / meses} />
                </td>
                <td>{usd(r.ultimoReal)}</td>
                <td className="font-semibold text-slate-900">{usd(r.proyeccion.punto)}</td>
                <td className="econ-t3">
                    {usd(r.proyeccion.lo80)} a {usd(r.proyeccion.hi80)}
                </td>
                <td className="izq text-slate-600">{nombreModelo(r.modelo)}</td>
                <td>{dec(r.mase)}</td>
                <td className="izq">
                    <Estado nivel={r.confianza} titulo={r.confianzaMotivo}>
                        {r.confianza}
                    </Estado>
                </td>
            </tr>
        ))}
    </>
);

const ProyeccionMotor: React.FC<Props> = ({ proyeccion, meses }) => {
    const { corrida, totales, saldoInicial, saldoFinalEstimado } = proyeccion;
    const ent = rubrosPorMonto(proyeccion.rubros, "ENTRADA");
    const sal = rubrosPorMonto(proyeccion.rubros, "SALIDA");
    const periodo = capitalizar(corrida.periodoProyectado);
    const fueraDelCalculo = [
        ...proyeccion.noCalculables,
        ...proyeccion.supuestosTesoreria.map((s) => ({ nombre: s.nombre ?? "", tipo: s.tipo ?? "", razon: s.razon ?? "" })),
    ];
    const sinAjuste = Object.entries(proyeccion.mesesSinAjuste ?? {}).filter(([, n]) => n > 0);

    return (
        <div className="space-y-2">
            <Encabezado
                titulo="Estado de flujo de caja proyectado"
                sub={`Flujo proyectado operativo · ${periodo} · cifras en USD`}
                meta={[
                    ["Datos", "Cierres mensuales (B11)"],
                    ["Corte", fechaCorta(corrida.fechaCorte)],
                    ["Corrida", corrida.corridaId.slice(0, 8)],
                ]}
            />

            {proyeccion.degradacion.nivel >= 3 && (
                <Alert
                    type="warning"
                    showIcon
                    message={`Historia corta (nivel ${proyeccion.degradacion.nivel} de 4)`}
                    description={`${proyeccion.degradacion.nota}. Use las cifras como orientación.`}
                />
            )}
            {proyeccion.baseRubros === "caja" && sinAjuste.length > 0 && (
                <Alert
                    type="info"
                    showIcon
                    message="Base caja con meses sin ajuste"
                    description={`En algunos meses faltó la cuenta de ajuste y se tomó el valor devengado: ${sinAjuste.map(([r, n]) => `${r} (${n})`).join(", ")}.`}
                />
            )}

            <Cifras>
                <Cifra et="Saldo inicial de fondos disponibles" v={usd(saldoInicial)} d={`Cuenta 11 al ${fechaCorta(corrida.fechaCorte)}`} />
                <Cifra et="Entradas proyectadas" v={usd(totales.entradas)} d={`${ent.length} rubros`} borde={COLOR.pos} />
                <Cifra et="Salidas proyectadas" v={usd(totales.salidas)} d={`${sal.length} rubros`} borde={COLOR.neg} />
                <Cifra et="Flujo neto" v={<span className={tono(totales.neto)}>{usdSigno(totales.neto)}</span>} d={`± ${usd(totales.sigmaNeto)} al 80%`} />
                <Cifra
                    et="Saldo final estimado"
                    v={usd(saldoFinalEstimado)}
                    d={saldoInicial ? `${porcentaje(totales.neto / saldoInicial, 2)} frente al inicial` : "Sin saldo inicial"}
                />
            </Cifras>

            <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_300px]">
                <Panel
                    titulo={`Flujo de caja proyectado: ${corrida.periodoProyectado}`}
                    sub="Intervalo de predicción al 80%"
                    sinRelleno
                    nota={
                        <p className="m-0">
                            El histórico muestra los cierres mensuales del rubro y, punteado, la proyección del período llevada a un mes. El
                            intervalo del total no es la suma de los intervalos: se compone en varianza suponiendo errores independientes, así
                            que si los rubros se mueven juntos el intervalo real es más ancho.
                        </p>
                    }
                >
                    <table className="econ-dat">
                        <thead>
                            <tr>
                                <th className="izq">Concepto</th>
                                <th className="izq">Histórico</th>
                                <th>Último real</th>
                                <th>Proyección</th>
                                <th>Intervalo 80%</th>
                                <th className="izq">Modelo</th>
                                <th title="Error escalado frente al modelo ingenuo; menor que 1 mejora la referencia">MASE</th>
                                <th className="izq">Confianza</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="grp">
                                <td colSpan={8}>Entradas de efectivo</td>
                            </tr>
                            <Filas lista={ent} meses={meses} />
                            <tr className="sub">
                                <td className="concepto">Total entradas</td>
                                <td />
                                <td />
                                <td>{usd(totales.entradas)}</td>
                                <td className="econ-t3">± {usd(totales.sigmaEntradas)}</td>
                                <td colSpan={3} />
                            </tr>
                            <tr className="grp">
                                <td colSpan={8}>Salidas de efectivo</td>
                            </tr>
                            <Filas lista={sal} meses={meses} />
                            <tr className="sub">
                                <td className="concepto">Total salidas</td>
                                <td />
                                <td />
                                <td>{usd(totales.salidas)}</td>
                                <td className="econ-t3">± {usd(totales.sigmaSalidas)}</td>
                                <td colSpan={3} />
                            </tr>
                            <tr className="tot">
                                <td className="concepto">Flujo neto del período</td>
                                <td />
                                <td />
                                <td className={tono(totales.neto)}>{usdSigno(totales.neto)}</td>
                                <td>± {usd(totales.sigmaNeto)}</td>
                                <td colSpan={3} />
                            </tr>
                            <tr>
                                <td className="concepto">Saldo inicial</td>
                                <td />
                                <td />
                                <td>{usd(saldoInicial)}</td>
                                <td colSpan={4} />
                            </tr>
                            <tr className="sub">
                                <td className="concepto">Saldo final estimado</td>
                                <td />
                                <td />
                                <td>{usd(saldoFinalEstimado)}</td>
                                <td colSpan={4} />
                            </tr>
                        </tbody>
                    </table>
                </Panel>

                <div className="flex flex-col gap-2 min-w-0">
                    <Panel titulo="Composición de las entradas" sub="USD">
                        <BarrasH filas={ent.map((r) => ({ n: r.rubro, v: r.proyeccion.punto }))} color={COLOR.pos} fmt={(f) => usd(f.v)} />
                    </Panel>
                    <Panel titulo="Composición de las salidas" sub="USD">
                        <BarrasH filas={sal.map((r) => ({ n: r.rubro, v: r.proyeccion.punto }))} color={COLOR.neg} fmt={(f) => usd(f.v)} />
                    </Panel>
                    {fueraDelCalculo.length > 0 && (
                        <Panel titulo="Rubros fuera del cálculo" sub="No están en los totales">
                            <div className="space-y-1.5">
                                {fueraDelCalculo.map((f) => (
                                    <div key={f.nombre}>
                                        <div className="text-[10px] font-semibold text-slate-800">{f.nombre}</div>
                                        <div className="text-[10px] text-slate-500">{f.razon}</div>
                                    </div>
                                ))}
                            </div>
                        </Panel>
                    )}
                </div>
            </div>

            <Panel
                titulo="Senda de 12 meses"
                sub={`Flujo neto mensual desde ${periodo.split(" a ")[0]}, en millones de USD`}
                der={
                    <div className="flex items-center gap-3 text-[9px] text-slate-500">
                        <span className="flex items-center gap-1">
                            <i className="inline-block w-4 border-t-2" style={{ borderColor: COLOR.acento }} />
                            Flujo neto proyectado
                        </span>
                        <span className="flex items-center gap-1">
                            <i className="inline-block w-4 h-2 rounded-sm" style={{ background: COLOR.acento, opacity: 0.15 }} />
                            Intervalo al 80%
                        </span>
                    </div>
                }
                nota={<p className="m-0">El intervalo se ensancha con el horizonte porque la incertidumbre se acumula mes a mes.</p>}
            >
                <SendaMotor proyeccion={proyeccion} />
            </Panel>
        </div>
    );
};

export default ProyeccionMotor;
