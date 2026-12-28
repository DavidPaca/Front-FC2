import React, { useEffect, useState } from "react";
import { Alert, Button, DatePicker, InputNumber, Spin, Tabs, Tag, Tooltip } from "antd";
import { CalendarOutlined, ExperimentOutlined, ReloadOutlined, TableOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import useProyeccionDiaria from "./hooks/useProyeccionDiaria";
import ProyeccionDiaria from "./components/ProyeccionDiaria";
import PrecisionModelo from "./components/PrecisionModelo";
import BotonSeleccion from "./components/BotonSeleccion";
import AvanceSeleccion, { EtiquetaModelos } from "./components/AvanceSeleccion";
import { EstilosEcon } from "../flujoCajaOperativoEconometrico/components/ui";
import { usd } from "../flujoCajaOperativoEconometrico/utils/econometrico";
import { fLarga } from "./utils/diaria";

type SubVista = "proyeccion" | "precision";

const SUBVISTAS: { key: SubVista; label: string; icono: React.ReactNode }[] = [
    { key: "proyeccion", label: "Proyección diaria", icono: <TableOutlined /> },
    { key: "precision", label: "Precisión del modelo", icono: <ExperimentOutlined /> },
];

const PosicionDiaria: React.FC = () => {
    const P = useProyeccionDiaria();
    const D = P.datos;
    const [sub, setSub] = useState<SubVista>("proyeccion");
    const [colchonTxt, setColchonTxt] = useState<number | null>(P.colchon);

    useEffect(() => setColchonTxt(P.colchon), [P.colchon]);
    const aplicarColchon = () => P.setColchon(colchonTxt == null || colchonTxt <= 0 ? null : colchonTxt);
    // El último día se pide como null: así comparte la consulta inicial
    const cambiarCorte = (d: string | null) => P.setCorte(!d || d === P.ultimo ? null : d);

    const sinSeleccion = !!D && !D.corrida.seleccionVigente;

    let cuerpo: React.ReactNode;
    if (P.error && !D) {
        cuerpo = (
            <Alert
                type="error"
                showIcon
                message="No se pudo proyectar la posición diaria"
                description={P.error}
                action={
                    <Button size="small" icon={<ReloadOutlined />} onClick={P.reintentar}>
                        Reintentar
                    </Button>
                }
            />
        );
    } else if (!D) {
        cuerpo = (
            <div className="flex flex-col justify-center items-center py-10 gap-2">
                <Spin size="large" />
                <span className="text-[11px] text-slate-500">Proyectando la posición diaria…</span>
            </div>
        );
    } else {
        cuerpo = (
            <Spin spinning={P.cargando}>
                {P.error && <Alert className="mb-2" type="error" showIcon message={P.error} />}
                {sub === "proyeccion" ? (
                    <ProyeccionDiaria D={D} operaciones={P.operaciones} setOperaciones={P.setOperaciones} />
                ) : (
                    <PrecisionModelo D={D} metodos={P.metodos} setMetodos={P.setMetodos} cargando={P.cargando} />
                )}
            </Spin>
        );
    }

    return (
        <div className="space-y-2 p-1">
            <EstilosEcon />
            <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-l-8 border-l-blue-600 flex items-center gap-2">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-2 rounded-xl flex items-center justify-center shadow-inner border border-blue-200/50">
                    <CalendarOutlined className="text-blue-600 text-lg" />
                </div>
                <div className="space-y-0.5">
                    <h1 className="text-base md:text-lg font-black text-slate-800 tracking-tight leading-none">Posición Diaria</h1>
                    <p className="text-[10px] text-slate-400 font-medium m-0">
                        Proyección de corto plazo (88 días) del saldo de fondos disponibles sobre los saldos diarios (B13)
                    </p>
                </div>
            </div>

            <div className="bg-white rounded-2xl px-3 pt-1 pb-3 shadow-md border border-gray-100 space-y-2">
                <Tabs
                    activeKey={sub}
                    onChange={(k) => setSub(k as SubVista)}
                    items={SUBVISTAS.map((s) => ({
                        key: s.key,
                        label: (
                            <span className="flex items-center gap-1.5 text-[11px]">
                                {s.icono} {s.label}
                            </span>
                        ),
                    }))}
                    className="-mb-2"
                />
                <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-2">
                    <div className="flex items-end gap-1.5 flex-wrap">
                        <div className="flex flex-col gap-0.5">
                            <label className="text-[9px] font-semibold text-slate-400 uppercase">Corte</label>
                            <DatePicker
                                className="h-10 min-w-[170px]"
                                format="DD/MM/YYYY"
                                allowClear={!!P.corte}
                                value={P.corte ? dayjs(P.corte) : D ? dayjs(D.corte) : null}
                                disabledDate={(d) => !!P.ultimo && d.format("YYYY-MM-DD") > P.ultimo}
                                onChange={(d) => cambiarCorte(d ? d.format("YYYY-MM-DD") : null)}
                            />
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <label className="text-[9px] font-semibold text-slate-400 uppercase">Colchón de liquidez (USD)</label>
                            <InputNumber<number>
                                className="h-10 min-w-[170px] flex items-center"
                                placeholder="Sin definir"
                                min={0}
                                value={colchonTxt}
                                onChange={setColchonTxt}
                                onBlur={aplicarColchon}
                                onPressEnter={aplicarColchon}
                                formatter={(v) => (v === undefined ? "" : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ","))}
                                parser={(v) => Number((v ?? "").replace(/,/g, ""))}
                            />
                        </div>
                        {D && (
                            <span className="text-[10px] text-slate-400 pb-3">
                                Corte: {fLarga(D.corte)} · saldo {usd(D.saldoInicial)}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {D && <Tag color="blue">Motor {D.corrida.motorVersion}</Tag>}
                        <EtiquetaModelos S={P.seleccion} D={D} />
                        <BotonSeleccion S={P.seleccion} deshabilitado={!D} />
                    </div>
                </div>
            </div>

            <AvanceSeleccion S={P.seleccion} />
            {sinSeleccion && !P.seleccion.enCurso && (
                <Tooltip title="La selección se guarda en el motor por huella de los saldos: cargar saldos diarios nuevos la invalida.">
                    <Alert
                        type="warning"
                        showIcon
                        message={`Sin selección de modelos vigente: todos los rubros se proyectan «sin cambio» (paseo aleatorio) hasta ${
                            P.seleccion.puedeElegir ? "correr «Elegir modelos»" : "que un administrador elija los modelos"
                        }.`}
                    />
                </Tooltip>
            )}

            <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100">{cuerpo}</div>
        </div>
    );
};

export default PosicionDiaria;
