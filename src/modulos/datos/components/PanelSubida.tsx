import React from "react";
import { Alert, Button, Spin, Tag } from "antd";
import { ReloadOutlined, UploadOutlined } from "@ant-design/icons";
import { EstructuraCarga } from "../../../types/cargaDatos";
import { EstadoSubida } from "../hooks/useSubidas";
import { ACCEPT, fFechaHora } from "../utils/carga";
import ZonaCarga from "./ZonaCarga";

interface Props {
    codigo: EstructuraCarga;
    titulo: string;
    descripcion: string;
    estado: EstadoSubida;
    onCambiar: (files: File[]) => void;
    onNueva: () => void;
    onSubir: () => void;
}

/** Tarjeta de subida de una estructura: zona de archivos, acciones y resultado de la última subida. */
const PanelSubida: React.FC<Props> = ({ codigo, titulo, descripcion, estado, onCambiar, onNueva, onSubir }) => {
    const r = estado.resultado;
    return (
        <div className="space-y-2">
            <div className="bg-white rounded-2xl p-4 md:p-5 shadow-md border border-gray-100">
                <Spin spinning={estado.subiendo} tip="Procesando archivos…">
                    <div className="mb-3">
                        <div className="flex items-center gap-2">
                            <h2 className="text-sm md:text-base font-bold text-slate-800 m-0">{titulo}</h2>
                            <Tag className="font-mono">{codigo}</Tag>
                        </div>
                        <p className="text-xs text-slate-400 m-0">{descripcion}</p>
                    </div>

                    <ZonaCarga archivos={estado.files} onCambiar={onCambiar} accept={ACCEPT} disabled={estado.subiendo} />

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        <p className="m-0 text-[11px] text-slate-400">
                            XML de la SEPS, uno por {codigo === "B13" ? "día" : "corte"}, o un ZIP con varios. Si el corte ya existe, se reemplaza.
                        </p>
                        <div className="flex gap-2">
                            <Button icon={<ReloadOutlined />} onClick={onNueva} disabled={estado.subiendo}>
                                Nueva carga
                            </Button>
                            <Button
                                type="primary"
                                icon={<UploadOutlined />}
                                onClick={onSubir}
                                loading={estado.subiendo}
                                disabled={estado.files.length === 0}
                            >
                                Subir {estado.files.length > 0 ? `${estado.files.length} archivo(s)` : "archivos"}
                            </Button>
                        </div>
                    </div>
                </Spin>
            </div>

            {r && (
                <Alert
                    type={r.ok ? "success" : "error"}
                    showIcon
                    message={`${r.ok ? "Última subida" : "Falló la subida"} · ${fFechaHora(r.en.toISOString())}`}
                    description={
                        <div className="space-y-0.5">
                            <div>{r.mensaje}</div>
                            <div className="text-[11px] text-slate-500 break-all">{r.archivos.join(", ")}</div>
                        </div>
                    }
                />
            )}
        </div>
    );
};

export default PanelSubida;
