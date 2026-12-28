import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";
import {
    CloseCircleOutlined,
    DownOutlined,
    RightOutlined,
    StopOutlined,
    UpOutlined,
    WarningOutlined,
} from "@ant-design/icons";
import { AlertaDashboardDTO } from "../../../types/dashboard";

const ESTILO = {
    critico: {
        borde: "border-l-rose-500",
        icono: <CloseCircleOutlined className="text-rose-600" />,
        etiqueta: "bg-rose-50 text-rose-700",
        boton: "!bg-rose-600 hover:!bg-rose-500",
    },
    advertencia: {
        borde: "border-l-amber-400",
        icono: <WarningOutlined className="text-amber-500" />,
        etiqueta: "bg-amber-50 text-amber-700",
        boton: "!bg-amber-500 hover:!bg-amber-400",
    },
};

/** Bloque «Requiere su atención hoy»: situaciones que comprometen la liquidez. */
const AlertasAtencion: React.FC<{ alertas: AlertaDashboardDTO[] }> = ({ alertas }) => {
    const navigate = useNavigate();
    const [abierto, setAbierto] = useState(true);

    if (alertas.length === 0)
        return (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[12px] text-emerald-800">
                <b>Sin alertas activas.</b> Ningún indicador del período requiere atención del comité.
            </div>
        );

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-3 py-2 flex flex-wrap items-center gap-2 bg-rose-50/40 border-b border-slate-100">
                <StopOutlined className="text-rose-600" />
                <b className="uppercase text-[11px] tracking-wide text-slate-700">
                    Requiere su atención hoy ({alertas.length})
                </b>
                <span className="text-[10px] px-2 py-0.5 rounded bg-rose-600 text-white">Comité de liquidez</span>
                <span className="text-[10px] text-slate-400 hidden md:inline">
                    Situaciones que comprometen la liquidez operativa en el horizonte seleccionado
                </span>
                <button
                    className="ml-auto text-[11px] text-blue-600 hover:underline"
                    onClick={() => setAbierto((v) => !v)}
                >
                    {abierto ? "Ocultar" : "Mostrar"} {abierto ? <UpOutlined /> : <DownOutlined />}
                </button>
            </div>

            {abierto &&
                alertas.map((a, i) => {
                    const e = ESTILO[a.nivel];
                    return (
                        <div
                            key={a.id}
                            className={`border-l-4 rounded-none ${e.borde} px-3 py-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2 ${i > 0 ? "border-t border-t-slate-100" : ""}`}
                        >
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                                    {e.icono}
                                    <b className="text-slate-800">{a.titulo}</b>
                                    <code className={`text-[10px] px-1.5 rounded ${e.etiqueta}`}>{a.etiqueta}</code>
                                </div>
                                <div className="text-[11px] text-slate-500 ml-5">{a.descripcion}</div>
                            </div>
                            {a.ruta && (
                                <div className="flex gap-2 shrink-0 ml-5 md:ml-0">
                                    {a.accion ? (
                                        <Button
                                            size="small"
                                            type="primary"
                                            className={`rounded-md font-semibold ${e.boton}`}
                                            onClick={() => navigate(a.ruta!)}
                                        >
                                            {a.accion} <RightOutlined />
                                        </Button>
                                    ) : (
                                        <Button size="small" type="link" onClick={() => navigate(a.ruta!)}>
                                            Ver detalle <RightOutlined />
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
        </div>
    );
};

export default AlertasAtencion;
