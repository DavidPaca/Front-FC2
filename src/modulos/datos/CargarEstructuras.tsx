import React, { Fragment, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert } from "antd";
import { CheckOutlined, CloudUploadOutlined, RightOutlined } from "@ant-design/icons";
import Swal from "sweetalert2";
import { EstructuraCarga } from "../../types/cargaDatos";
import useSubidas from "./hooks/useSubidas";
import EncabezadoCarga from "./components/EncabezadoCarga";
import PanelSubida from "./components/PanelSubida";
import ResumenCarga from "./components/ResumenCarga";
import { ESTRUCTURAS, esEstructura, previasPendientes } from "./utils/carga";

/** Carga de las estructuras SEPS D01 → C01 → C02 → S01; cada pestaña conserva su propia subida. */
const CargarEstructuras: React.FC = () => {
    const [params, setParams] = useSearchParams();
    const inicial = params.get("estructura");
    const [activa, setActiva] = useState<EstructuraCarga>(esEstructura(inicial) ? inicial : "D01");
    const [subidas, setSubidas] = useState<Set<EstructuraCarga>>(new Set());
    const [refresh, setRefresh] = useState(0);

    const S = useSubidas((e) => {
        setSubidas((prev) => new Set(prev).add(e));
        setRefresh((n) => n + 1);
    });

    const seleccionar = (e: EstructuraCarga) => {
        setActiva(e);
        setParams({ estructura: e }, { replace: true });
    };

    const confirmarOrden = async (): Promise<boolean> => {
        const faltan = previasPendientes(activa, subidas);
        if (faltan.length === 0) return true;
        const r = await Swal.fire({
            icon: "question",
            title: "¿Está cargando un corte nuevo?",
            html:
                `Para un corte nuevo el orden es <b>D01 → C01 → C02 → S01</b>, y en esta sesión aún no se subió ` +
                `<b>${faltan.map((f) => f.codigo).join(", ")}</b>.<br/>Si solo está corrigiendo un corte, puede continuar.`,
            showCancelButton: true,
            confirmButtonText: "Continuar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#2563eb",
        });
        return r.isConfirmed;
    };

    const def = ESTRUCTURAS.find((e) => e.codigo === activa)!;

    return (
        <div className="space-y-2 p-1">
            <EncabezadoCarga
                icono={<CloudUploadOutlined />}
                titulo="Cargar Estructuras"
                descripcion="Estructuras SEPS de depósitos, cartera y socios (XML o ZIP)"
            />

            <div className="bg-white rounded-2xl p-2 shadow-md border border-gray-100">
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                    {ESTRUCTURAS.map((e, i) => {
                        const esActiva = e.codigo === activa;
                        const lista = subidas.has(e.codigo);
                        return (
                            <Fragment key={e.codigo}>
                                <button
                                    type="button"
                                    onClick={() => seleccionar(e.codigo)}
                                    className={`flex flex-1 items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                                        esActiva ? "bg-blue-600 text-white shadow" : "bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                                    }`}
                                >
                                    <span
                                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                            esActiva ? "bg-white text-blue-600" : lista ? "bg-green-500 text-white" : "bg-slate-200 text-slate-500"
                                        }`}
                                    >
                                        {lista && !esActiva ? <CheckOutlined /> : i + 1}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-xs font-bold">{e.label}</span>
                                        <span className={`text-[10px] font-mono ${esActiva ? "text-white/70" : "text-slate-400"}`}>
                                            {e.codigo} · {esActiva ? "Activa" : lista ? "Cargada" : "Pendiente"}
                                        </span>
                                    </span>
                                </button>
                                {i < ESTRUCTURAS.length - 1 && (
                                    <RightOutlined className={`hidden sm:block text-xs ${lista ? "text-green-500" : "text-slate-300"}`} />
                                )}
                            </Fragment>
                        );
                    })}
                </div>
            </div>

            <Alert
                type="info"
                showIcon
                closable
                message={
                    <span className="text-xs">
                        Para un <b>corte nuevo</b> cargue en orden <b>D01 → C01 → C02 → S01</b>. Para <b>corregir un corte</b>, vaya
                        directo a su pestaña: el archivo reemplaza lo que había de ese corte.
                    </span>
                }
            />

            <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
                <div className="lg:order-2">
                    <ResumenCarga estructura={activa} refreshKey={refresh} />
                </div>
                <div className="lg:order-1 lg:col-span-2">
                    <PanelSubida
                        key={activa}
                        codigo={activa}
                        titulo={def.label}
                        descripcion={def.descripcion}
                        estado={S.de(activa)}
                        onCambiar={(f) => S.setFiles(activa, f)}
                        onNueva={() => S.nuevaCarga(activa)}
                        onSubir={() => S.subir(activa, confirmarOrden)}
                    />
                </div>
            </div>
        </div>
    );
};

export default CargarEstructuras;
