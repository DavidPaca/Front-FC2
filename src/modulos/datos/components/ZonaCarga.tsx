import React, { useState } from "react";
import { Upload } from "antd";
import type { RcFile } from "antd/es/upload";
import { CloseOutlined, CloudUploadOutlined, FileOutlined, FileZipOutlined, WarningOutlined } from "@ant-design/icons";
import { agregarArchivos, formatoTamano, formatosLista } from "../utils/carga";

interface Props {
    archivos: File[];
    onCambiar: (archivos: File[]) => void;
    accept: string;
    disabled?: boolean;
}

/** Arrastrar y soltar sobre Upload.Dragger; antd nunca sube: la subida es una sola petición manual. */
const ZonaCarga: React.FC<Props> = ({ archivos, onCambiar, accept, disabled }) => {
    const [omitidos, setOmitidos] = useState<{ duplicados: string[]; rechazados: string[] }>({ duplicados: [], rechazados: [] });

    const beforeUpload = (file: RcFile, lote: RcFile[]) => {
        if (file === lote[lote.length - 1]) {
            const { combinados, duplicados, rechazados } = agregarArchivos(archivos, lote, accept);
            setOmitidos({ duplicados, rechazados });
            onCambiar(combinados);
        }
        return false;
    };

    const quitar = (i: number) => {
        setOmitidos({ duplicados: [], rechazados: [] });
        onCambiar(archivos.filter((_, j) => j !== i));
    };

    return (
        <div>
            <Upload.Dragger multiple accept={accept} disabled={disabled} showUploadList={false} beforeUpload={beforeUpload}>
                <div className="flex flex-col items-center gap-1 py-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 border border-blue-100">
                        <CloudUploadOutlined className="text-2xl text-blue-600" />
                    </div>
                    <p className="text-sm font-semibold text-slate-700 m-0">Arrastre y suelte sus archivos aquí</p>
                    <p className="text-xs text-slate-400 m-0">
                        o <span className="font-medium text-blue-600 underline">selecciónelos</span> desde su equipo
                    </p>
                    <div className="mt-1 flex gap-1.5">
                        {formatosLista(accept).map((ext) => (
                            <span key={ext} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                {ext}
                            </span>
                        ))}
                    </div>
                </div>
            </Upload.Dragger>

            {(omitidos.duplicados.length > 0 || omitidos.rechazados.length > 0) && (
                <div className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-700">
                    <WarningOutlined className="mt-0.5" />
                    <div>
                        {omitidos.duplicados.length > 0 && <div>Omitido por nombre repetido: {omitidos.duplicados.join(", ")}</div>}
                        {omitidos.rechazados.length > 0 && <div>Formato no admitido: {omitidos.rechazados.join(", ")}</div>}
                    </div>
                </div>
            )}

            {archivos.length > 0 && (
                <ul className="mt-3 space-y-1.5 max-h-64 overflow-auto pl-0 list-none">
                    {archivos.map((f, i) => (
                        <li
                            key={`${f.name}-${f.size}`}
                            className="flex items-center justify-between rounded-lg border border-slate-100 bg-white px-3 py-1.5 shadow-sm"
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                {f.name.toLowerCase().endsWith(".zip") ? (
                                    <FileZipOutlined className="text-amber-500" />
                                ) : (
                                    <FileOutlined className="text-blue-600" />
                                )}
                                <span className="truncate text-xs font-medium text-slate-700">{f.name}</span>
                                <span className="shrink-0 text-[10px] text-slate-400">{formatoTamano(f.size)}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => quitar(i)}
                                disabled={disabled}
                                aria-label={`Quitar ${f.name}`}
                                className="ml-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                            >
                                <CloseOutlined className="text-[10px]" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default ZonaCarga;
