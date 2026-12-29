import React, { useState } from "react";
import { Alert, Segmented } from "antd";
import { MotorFCOperacionTesoreriaDTO, MotorFCProyeccionDiariaDTO } from "../../../../types/motorFC";
import { usd, usdSigno } from "../../flujoCajaOperativoEconometrico/utils/econometrico";
import { COLOR, Cifra, Cifras, Encabezado, Panel } from "../../flujoCajaOperativoEconometrico/components/ui";
import { fDiaMes, fLarga } from "../utils/diaria";
import SaldoDiario from "./SaldoDiario";
import TablaTramos, { VistaTramos } from "./TablaTramos";
import OperacionesTesoreria from "./OperacionesTesoreria";

const VISTAS: { value: VistaTramos; label: string }[] = [
    { value: "dias", label: "Días 1–15" },
    { value: "semanas", label: "Semanas y mes siguiente" },
];

const ProyeccionDiaria: React.FC<{
    D: MotorFCProyeccionDiariaDTO;
    operaciones: MotorFCOperacionTesoreriaDTO[];
    setOperaciones: (o: MotorFCOperacionTesoreriaDTO[]) => void;
}> = ({ D, operaciones, setOperaciones }) => {
    const [vista, setVista] = useState<VistaTramos>("dias");
    const ultimo = D.fechas.length - 1;
    const ch = D.colchon;
    const i15 = (D.tramos.find((t) => t.tramo === "D15")?.hasta ?? 15) - 1;
    const minimo = ch ? ch.saldoMinimo : Math.min(...D.saldo.diario.filter((_, i) => D.opera[i]));
    const nh = D.historia.fechas.length;

    return (
        <div className="space-y-2">
            <Encabezado
                titulo="Posición diaria de liquidez"
                sub={`Saldo de fondos disponibles (cuenta 11) proyectado día a día, del ${fLarga(D.fechas[0])} al ${fLarga(D.fechas[ultimo])} · USD`}
                meta={[
                    ["Datos", "Saldos diarios (B13)"],
                    ["Corte", fLarga(D.corte)],
                    ["Corrida", D.corrida.corridaId.slice(0, 8)],
                ]}
            />

            {ch && ch.diasPorDebajo > 0 && (
                <Alert
                    type="error"
                    showIcon
                    message={
                        <span className="text-[11px]">
                            <b>
                                El saldo cae por debajo del colchón {ch.diasPorDebajo === 1 ? "un día hábil" : `${ch.diasPorDebajo} días hábiles`}
                            </b>
                            {ch.primerDiaPorDebajo && `, el primero el ${fLarga(ch.primerDiaPorDebajo)}`}. Saldo mínimo proyectado: {usd(ch.saldoMinimo)} el{" "}
                            {fLarga(ch.fechaSaldoMinimo)}.
                        </span>
                    }
                />
            )}
            {D.avisos.length > 0 && (
                <Alert
                    type="warning"
                    showIcon
                    message={
                        <span className="text-[11px]">
                            <b>Fechas con comportamiento estacional en el horizonte:</b> {D.avisos.join("; ")}.
                        </span>
                    }
                />
            )}

            <Cifras>
                <Cifra et="Saldo al corte" v={usd(D.saldoInicial)} d={fLarga(D.corte)} />
                <Cifra et="Saldo al día 15" v={usd(D.saldo.diario[i15])} d={fDiaMes(D.fechas[i15])} />
                <Cifra
                    et="Saldo al cierre del horizonte"
                    v={usd(D.saldo.diario[ultimo])}
                    d={`${usdSigno(D.saldo.diario[ultimo] - D.saldoInicial)} frente al corte`}
                />
                <Cifra et="Saldo mínimo proyectado" v={usd(minimo)} d={ch ? fDiaMes(ch.fechaSaldoMinimo) : "Días hábiles"} borde={COLOR.aviso} />
                <Cifra
                    et="Días bajo el colchón"
                    v={ch ? <span className={ch.diasPorDebajo ? "econ-neg" : "econ-pos"}>{ch.diasPorDebajo || "Ninguno"}</span> : "—"}
                    d={ch ? `Colchón de ${usd(ch.valor)}` : "Defina el colchón para evaluarlo"}
                    borde={ch && ch.diasPorDebajo ? COLOR.neg : COLOR.pos}
                />
            </Cifras>

            <Panel
                titulo="Saldo de fondos disponibles"
                sub={`${nh ? `${nh} días reales y ` : ""}${D.fechas.length} proyectados`}
                der={
                    <div className="flex items-center gap-3 text-[9px] text-slate-500">
                        {nh > 0 && <Leyenda color={COLOR.historia}>Real</Leyenda>}
                        <Leyenda color={COLOR.acento}>Proyectado</Leyenda>
                        {ch && <Leyenda color={COLOR.neg} punteada>Colchón</Leyenda>}
                        {operaciones.length > 0 && <Leyenda color={COLOR.aviso} punto>Operación de tesorería</Leyenda>}
                    </div>
                }
                nota={
                    <p className="m-0">
                        Las franjas sombreadas separan los horizontes que el motor evalúa por separado: días 1 a 15, semanas 1–2, semanas 3–6 y el mes
                        siguiente. Cada uno usa el método que mejor funcionó en ese plazo.
                    </p>
                }
            >
                <SaldoDiario D={D} />
            </Panel>

            <Panel titulo="Flujo por tramo" sinRelleno der={<Segmented size="small" value={vista} onChange={(v) => setVista(v as VistaTramos)} options={VISTAS} />}>
                <TablaTramos D={D} vista={vista} />
            </Panel>

            <OperacionesTesoreria D={D} operaciones={operaciones} setOperaciones={setOperaciones} />
        </div>
    );
};

const Leyenda: React.FC<{ color: string; punteada?: boolean; punto?: boolean; children: React.ReactNode }> = ({ color, punteada, punto, children }) => (
    <span className="flex items-center gap-1">
        {punto ? (
            <i className="inline-block w-2 h-2 rounded-full bg-white" style={{ border: `1.8px solid ${color}` }} />
        ) : (
            <i className="inline-block w-3" style={{ borderTop: `2px ${punteada ? "dashed" : "solid"} ${color}` }} />
        )}
        {children}
    </span>
);

export default ProyeccionDiaria;
