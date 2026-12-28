import React, { useEffect, useState } from "react";
import { Alert, Empty, Skeleton, Tag } from "antd";
import { DatabaseOutlined } from "@ant-design/icons";
import { getResumenCarga, mensajeErrorCarga } from "../../../services/cargaDatosService";
import { CargaResumenDTO, EstructuraCarga } from "../../../types/cargaDatos";
import { fFecha, fFechaHora, num } from "../utils/carga";

interface Props {
    estructura: EstructuraCarga;
    /** Cambia tras una subida exitosa para volver a consultar. */
    refreshKey: number;
    /** "día" en B13 (un corte por día), "corte" en el resto. */
    unidad?: string;
}

const Rotulo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">{children}</div>
);

const ResumenCarga: React.FC<Props> = ({ estructura, refreshKey, unidad = "corte" }) => {
    const [data, setData] = useState<CargaResumenDTO | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let vigente = true;
        setCargando(true);
        setError(null);
        getResumenCarga(estructura)
            .then((r) => vigente && setData(r ?? null))
            .catch((e) => {
                if (!vigente) return;
                setData(null);
                setError(mensajeErrorCarga(e));
            })
            .finally(() => vigente && setCargando(false));
        return () => {
            vigente = false;
        };
    }, [estructura, refreshKey]);

    const u = data?.ultimaCarga;
    const plural = unidad === "día" ? "días" : "cortes";

    let cuerpo: React.ReactNode;
    if (cargando) cuerpo = <Skeleton active paragraph={{ rows: 4 }} />;
    else if (error) cuerpo = <Alert type="error" showIcon message="No se pudo obtener el resumen" description={error} />;
    else if (!data || (data.totalRegistros === 0 && !u))
        cuerpo = <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Aún no hay datos cargados para esta estructura." />;
    else
        cuerpo = (
            <div className="space-y-4">
                <div>
                    <Rotulo>Última carga</Rotulo>
                    {u ? (
                        <div className="mt-1.5 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-sm text-slate-700">{fFechaHora(u.cargadoEn)}</span>
                                {u.fuente === "BACKFILL" ? (
                                    <Tag color="default">Registro inicial</Tag>
                                ) : u.reemplazo ? (
                                    <Tag color="orange">Reemplazó el {unidad}</Tag>
                                ) : (
                                    <Tag color="green">Nueva</Tag>
                                )}
                            </div>
                            <div className="text-xs text-slate-500">
                                {unidad === "día" ? "Día" : "Corte"} {fFecha(u.fechaCorte)} · {u.usuario || "—"}
                            </div>
                            {u.archivo && (
                                <div className="truncate text-[11px] text-slate-400" title={u.archivo}>
                                    {u.archivo}
                                </div>
                            )}
                            <div className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                {num(u.filas)} registros
                            </div>
                        </div>
                    ) : (
                        <p className="mt-1.5 mb-0 text-xs text-slate-400">Sin cargas registradas en la bitácora.</p>
                    )}
                </div>

                <div>
                    <Rotulo>En base (acumulado)</Rotulo>
                    <div className="mt-1.5 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 p-4 text-white">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-white/70">
                            <DatabaseOutlined /> Registros
                        </div>
                        <div className="mt-0.5 text-2xl font-black tabular-nums">{num(data.totalRegistros)}</div>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium">
                            <span className="rounded-md bg-white/15 px-2 py-0.5">
                                {num(data.cortes)} {data.cortes === 1 ? unidad : plural}
                            </span>
                            {data.corteDesde && (
                                <span className="rounded-md bg-white/15 px-2 py-0.5">
                                    {fFecha(data.corteDesde)} → {fFecha(data.corteHasta)}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {data.cortesSimulados > 0 && (
                    <Alert
                        type="warning"
                        showIcon
                        message={`${num(data.cortesSimulados)} ${data.cortesSimulados === 1 ? unidad : plural} con datos simulados`}
                        description="Se reemplazan al subir el archivo real de ese corte."
                    />
                )}
            </div>
        );

    return (
        <div className="bg-white rounded-2xl p-4 shadow-md border border-gray-100">
            <div className="mb-3 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <DatabaseOutlined />
                </span>
                <h2 className="text-sm font-bold text-slate-800 m-0">Resumen de carga</h2>
                <Tag className="ml-auto font-mono">{estructura}</Tag>
            </div>
            {cuerpo}
        </div>
    );
};

export default ResumenCarga;
