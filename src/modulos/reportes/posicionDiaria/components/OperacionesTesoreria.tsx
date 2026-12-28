import React, { useMemo, useState } from "react";
import { Button, Input, InputNumber, Select } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { MotorFCOperacionTesoreriaDTO, MotorFCProyeccionDiariaDTO, RubroOperacion } from "../../../../types/motorFC";
import { usdSigno } from "../../flujoCajaOperativoEconometrico/utils/econometrico";
import { Panel, tono } from "../../flujoCajaOperativoEconometrico/components/ui";
import { SUPUESTOS, fDiaMes, fDiaSemana } from "../utils/diaria";

const OperacionesTesoreria: React.FC<{
    D: MotorFCProyeccionDiariaDTO;
    operaciones: MotorFCOperacionTesoreriaDTO[];
    setOperaciones: (o: MotorFCOperacionTesoreriaDTO[]) => void;
}> = ({ D, operaciones, setOperaciones }) => {
    const habiles = useMemo(() => D.fechas.filter((_, i) => D.opera[i]), [D]);
    const nombre = useMemo(() => Object.fromEntries(D.rubros.map((r) => [r.clave, r.nombre])), [D]);
    const [fecha, setFecha] = useState<string | undefined>(undefined);
    const [rubro, setRubro] = useState<RubroOperacion>("inversiones");
    const [monto, setMonto] = useState<number | null>(null);
    const [descripcion, setDescripcion] = useState("");

    const dia = fecha && habiles.includes(fecha) ? fecha : habiles[0];
    const valida = !!dia && monto != null && Number.isFinite(monto) && monto !== 0;

    const agregar = () => {
        if (!valida) return;
        const nueva = { fecha: dia, rubro, monto: monto as number, descripcion: descripcion.trim() };
        setOperaciones([...operaciones, nueva].sort((a, b) => a.fecha.localeCompare(b.fecha)));
        setMonto(null);
        setDescripcion("");
    };

    return (
        <Panel
            titulo="Operaciones de tesorería previstas"
            sub="Inversiones y obligaciones financieras"
            sinRelleno
            nota={
                <p className="m-0">
                    Estos dos rubros no se pronostican: dependen de decisiones de la entidad. Sin operaciones registradas se proyectan en cero. Monto
                    positivo si entra a caja (vencimiento de una inversión, crédito recibido) y negativo si sale. Las operaciones se aplican en esta
                    pantalla y no se guardan.
                </p>
            }
        >
            <table className="econ-dat">
                <thead>
                    <tr>
                        <th className="izq">Fecha</th>
                        <th className="izq">Rubro</th>
                        <th className="izq">Descripción</th>
                        <th>Monto</th>
                        <th />
                    </tr>
                </thead>
                <tbody>
                    {operaciones.length === 0 && (
                        <tr>
                            <td colSpan={5} className="izq econ-t3">
                                Sin operaciones registradas.
                            </td>
                        </tr>
                    )}
                    {operaciones.map((o, k) => {
                        const fuera = !D.fechas.includes(o.fecha);
                        return (
                            <tr key={`${o.fecha}-${k}`} className={fuera ? "opacity-50" : undefined} title={fuera ? "Fuera del horizonte de este corte: no se aplica" : undefined}>
                                <td className="izq">{fDiaMes(o.fecha)}</td>
                                <td className="izq">{nombre[o.rubro] || o.rubro}</td>
                                <td className="izq" style={{ whiteSpace: "normal" }}>
                                    {o.descripcion || <span className="econ-t3">—</span>}
                                </td>
                                <td className={tono(o.monto)}>{usdSigno(o.monto)}</td>
                                <td>
                                    <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => setOperaciones(operaciones.filter((_, i) => i !== k))} />
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-slate-200">
                <Select
                    size="small"
                    className="min-w-[110px]"
                    aria-label="Fecha"
                    value={dia}
                    onChange={setFecha}
                    options={habiles.map((f) => ({ value: f, label: `${fDiaSemana(f)} · ${fDiaMes(f)}` }))}
                />
                <Select
                    size="small"
                    className="min-w-[180px]"
                    aria-label="Rubro"
                    value={rubro}
                    onChange={setRubro}
                    options={SUPUESTOS.map((r) => ({ value: r, label: nombre[r] || r }))}
                />
                <Input size="small" className="flex-1 min-w-[160px]" placeholder="Descripción" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
                <InputNumber<number>
                    size="small"
                    className="w-[150px]"
                    aria-label="Monto en USD"
                    placeholder="Monto USD"
                    value={monto}
                    onChange={setMonto}
                    formatter={(v) => (v === undefined ? "" : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ","))}
                    parser={(v) => Number((v ?? "").replace(/,/g, ""))}
                    onPressEnter={agregar}
                />
                <Button size="small" type="primary" icon={<PlusOutlined />} disabled={!valida} onClick={agregar}>
                    Agregar
                </Button>
            </div>
        </Panel>
    );
};

export default OperacionesTesoreria;
