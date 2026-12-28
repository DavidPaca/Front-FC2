import React from "react";
import { MotorFCProyeccionDiariaDTO, MotorFCRubroDiarioDTO, RubroOperacion } from "../../../../types/motorFC";
import { usd, usdSigno } from "../../flujoCajaOperativoEconometrico/utils/econometrico";
import { tono } from "../../flujoCajaOperativoEconometrico/components/ui";
import { SUPUESTOS, fDiaMes, fDiaSemana, mesCorto, nombreTramo } from "../utils/diaria";

export type VistaTramos = "dias" | "semanas";

const TablaTramos: React.FC<{ D: MotorFCProyeccionDiariaDTO; vista: VistaTramos }> = ({ D, vista }) => {
    const cols = D.tramos.map((t, j) => ({ ...t, j })).filter((t) => (vista === "dias" ? t.tramo[0] === "D" : t.tramo[0] !== "D"));
    const fecha = (i: number) => D.fechas[i - 1];
    const apertura = (j: number) => (j === 0 ? D.saldoInicial : D.saldo.cierreTramo[j - 1]);
    const bajo = (v: number) => !!D.colchon && v < D.colchon.valor;
    const ent = D.rubros.filter((r) => r.tipo === "ENTRADA");
    const sal = D.rubros.filter((r) => r.tipo === "SALIDA");
    const suma = (l: MotorFCRubroDiarioDTO[], j: number) => l.reduce((a, r) => a + r.porTramo[j], 0);
    const celda = (v: number) => (Math.abs(v) < 0.5 ? <span className="econ-t3">0</span> : usd(v));

    const filas = (lista: MotorFCRubroDiarioDTO[]) =>
        lista.map((r) => (
            <tr key={r.clave}>
                <td className="concepto">
                    {r.nombre}
                    <span className="cod">
                        {r.cuentas}
                        {SUPUESTOS.includes(r.clave as RubroOperacion) ? " · operaciones de tesorería" : ""}
                    </span>
                </td>
                {cols.map((t) => (
                    <td key={t.tramo}>{celda(r.porTramo[t.j])}</td>
                ))}
            </tr>
        ));

    return (
        <table className="econ-dat">
            <thead>
                <tr>
                    <th className="izq">Concepto</th>
                    {cols.map((t) => {
                        const habil = vista !== "dias" || !!D.opera[t.desde - 1];
                        return (
                            <th key={t.tramo} style={habil ? undefined : { color: "#cbd5e1" }} title={habil ? undefined : "Día no hábil"}>
                                <div className={habil ? "text-slate-700" : undefined}>{vista === "dias" ? fDiaSemana(fecha(t.desde)) : nombreTramo(t)}</div>
                                <div className="font-normal normal-case">
                                    {vista === "dias" ? mesCorto(fecha(t.desde)) : `${fDiaMes(fecha(t.desde))} – ${fDiaMes(fecha(t.hasta))}`}
                                </div>
                            </th>
                        );
                    })}
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td className="concepto">Saldo de apertura</td>
                    {cols.map((t) => (
                        <td key={t.tramo}>{usd(apertura(t.j))}</td>
                    ))}
                </tr>
                <tr className="grp">
                    <td colSpan={cols.length + 1}>Entradas</td>
                </tr>
                {filas(ent)}
                <tr className="sub">
                    <td className="concepto">Total entradas</td>
                    {cols.map((t) => (
                        <td key={t.tramo}>{usd(suma(ent, t.j))}</td>
                    ))}
                </tr>
                <tr className="grp">
                    <td colSpan={cols.length + 1}>Salidas</td>
                </tr>
                {filas(sal)}
                <tr className="sub">
                    <td className="concepto">Total salidas</td>
                    {cols.map((t) => (
                        <td key={t.tramo}>{usd(suma(sal, t.j))}</td>
                    ))}
                </tr>
                <tr>
                    <td className="concepto">Flujo neto</td>
                    {cols.map((t) => (
                        <td key={t.tramo} className={tono(D.neto.porTramo[t.j])}>
                            {usdSigno(D.neto.porTramo[t.j])}
                        </td>
                    ))}
                </tr>
                <tr className="tot">
                    <td className="concepto">Saldo de cierre</td>
                    {cols.map((t) => {
                        const v = D.saldo.cierreTramo[t.j];
                        return (
                            <td key={t.tramo} className={bajo(v) ? "econ-neg" : ""} title={bajo(v) ? "Por debajo del colchón de liquidez" : undefined}>
                                {usd(v)}
                            </td>
                        );
                    })}
                </tr>
            </tbody>
        </table>
    );
};

export default TablaTramos;
