import React from "react";
import { ModeloMotor, MotorFCProyeccionDTO, NivelConfianzaMotor } from "../../../../types/motorFC";
import { MODELOS, capitalizar, dec, fechaCorta, nombreModelo } from "../utils/econometrico";
import { BarrasH, COLOR, Cifra, Cifras, Encabezado, Estado, Panel } from "./ui";

const NIVELES: [NivelConfianzaMotor, string][] = [
    ["Alta", COLOR.pos],
    ["Media", COLOR.aviso],
    ["Baja", COLOR.neg],
];

const DiagnosticoMotor: React.FC<{ proyeccion: MotorFCProyeccionDTO }> = ({ proyeccion }) => {
    const { corrida, rubros, degradacion } = proyeccion;
    const orden = [...rubros].sort((a, b) => (a.mase ?? 9) - (b.mase ?? 9));
    const ciclos = Math.floor(corrida.nCortes / 12);
    const modelos = Object.keys(MODELOS) as ModeloMotor[];
    const cuenta = NIVELES.map(([nivel, color]) => ({ nivel, color, lista: rubros.filter((r) => r.confianza === nivel) }));

    return (
        <div className="space-y-2">
            <Encabezado
                titulo="Diagnóstico de modelos"
                sub={`Flujo proyectado operativo · validación cruzada de origen móvil, un mes adelante · ${capitalizar(corrida.periodoProyectado)}`}
                meta={[
                    ["Corte", fechaCorta(corrida.fechaCorte)],
                    ["Observaciones", corrida.nCortes],
                    ["Huella", corrida.hashDataset?.slice(0, 12) ?? "—"],
                ]}
            />

            <Cifras columnas={4}>
                {cuenta.map((c) => (
                    <Cifra
                        key={c.nivel}
                        et={`Confianza ${c.nivel.toLowerCase()}`}
                        v={`${c.lista.length} de ${rubros.length}`}
                        d={c.lista.map((r) => r.rubro).join(", ") || "Ningún rubro"}
                        titulo={c.lista.map((r) => r.rubro).join("\n")}
                        borde={c.color}
                    />
                ))}
                <Cifra et="Historia disponible" v={`${corrida.nCortes} meses`} d={ciclos === 1 ? "1 ciclo anual completo" : `${ciclos} ciclos anuales completos`} />
            </Cifras>

            <Panel
                titulo="Selección de modelo por rubro"
                sub="MASE fuera de muestra; en verde, el modelo elegido"
                sinRelleno
                nota={
                    <>
                        <p className="m-0">
                            <b>MASE</b> divide el error medio absoluto por el de un pronóstico ingenuo: por debajo de 1 el modelo aporta, por encima
                            no supera la referencia. Permite comparar rubros de tamaños muy distintos.
                        </p>
                        <p className="m-0">
                            <b>Ljung-Box</b> contrasta si los residuos conservan estructura; un p-valor menor que 0.05 indica señal sin capturar.{" "}
                            <b>sMAPE</b> pierde sentido en series que cruzan el cero, como las captaciones netas: ahí manda el MASE.
                        </p>
                        <p className="m-0">
                            La media estacional de 4 años necesita 48 meses antes de cada ventana; con {corrida.nCortes} cierres puede quedar sin
                            calcular (—).
                        </p>
                    </>
                }
            >
                <table className="econ-dat">
                    <thead>
                        <tr>
                            <th className="izq">Rubro</th>
                            <th>Obs.</th>
                            {modelos.map((m) => (
                                <th key={m} title={MODELOS[m].descripcion}>
                                    {MODELOS[m].nombre}
                                </th>
                            ))}
                            <th className="izq">Elegido</th>
                            <th>sMAPE</th>
                            <th>Ljung-Box p</th>
                            <th className="izq">Confianza</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orden.map((r) => (
                            <tr key={r.rubro}>
                                <td className="concepto">
                                    {r.rubro}
                                    <span className="cod">{r.cuentas}</span>
                                </td>
                                <td className="econ-t3">{r.nObs}</td>
                                {modelos.map((m) => (
                                    <td key={m} className={r.modelo === m ? "mejor" : "econ-t3"}>
                                        {dec(r.masePorModelo[m] ?? null, 3)}
                                    </td>
                                ))}
                                <td className="izq">{nombreModelo(r.modelo)}</td>
                                <td className="econ-t3">{r.smape == null ? "—" : `${dec(r.smape, 1)}%`}</td>
                                <td className={r.lbP != null && r.lbP < 0.05 ? "econ-neg" : "econ-t3"}>{dec(r.lbP, 3)}</td>
                                <td className="izq">
                                    <Estado nivel={r.confianza} titulo={r.confianzaMotivo}>
                                        {r.confianza}
                                    </Estado>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Panel>

            <div className="grid gap-2 xl:grid-cols-2">
                <Panel
                    titulo="Restricción muestral"
                    sub="Por qué se compite con ETS y no solo con SARIMAX"
                    nota={
                        <p className="m-0">
                            Nivel de degradación declarado por el motor: <b>{degradacion.nivel}</b>. {degradacion.nota}
                        </p>
                    }
                >
                    <p className="text-[10px] text-slate-600 leading-relaxed mt-0 mb-2">
                        Un SARIMAX(1,1,1)(1,1,1)₁₂ estima cinco parámetros y la diferencia estacional consume doce observaciones. Con 10 a 15
                        observaciones por parámetro, el piso es de 72 meses y lo cómodo de 96 a 120; cada variable exógena suma unas 12 más. Un ETS
                        amortiguado estima menos parámetros y aguanta mejor series cortas, por eso compiten ambos y decide la validación cruzada.
                    </p>
                    <dl className="grid grid-cols-3 gap-2 m-0">
                        {[
                            ["Observaciones disponibles", corrida.nCortes, ""],
                            ["Ciclos anuales completos", ciclos, ""],
                            ["Mínimo para SARIMAX", 72, corrida.nCortes < 72 ? "econ-neg" : "econ-pos"],
                        ].map(([k, v, c]) => (
                            <div key={k}>
                                <dt className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{k}</dt>
                                <dd className={`m-0 text-[12px] font-semibold text-slate-800 ${c}`}>{v}</dd>
                            </div>
                        ))}
                    </dl>
                </Panel>
                <Panel
                    titulo="Distribución de la confianza"
                    sub="Rubros por nivel"
                    nota={
                        <p className="m-0">
                            La confianza mide capacidad predictiva relativa al tamaño de cada serie, no su peso en dólares. Lo que debe preocupar es
                            un rubro poco predecible y grande: conviene cruzarla con la contribución al error del backtesting.
                        </p>
                    }
                >
                    <BarrasH
                        filas={cuenta.map((c) => ({ n: c.nivel, v: c.lista.length, color: c.color }))}
                        fmt={(f) => `${f.v} de ${rubros.length}`}
                    />
                </Panel>
            </div>
        </div>
    );
};

export default DiagnosticoMotor;
