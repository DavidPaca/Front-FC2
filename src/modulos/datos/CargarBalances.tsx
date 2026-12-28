import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Segmented } from "antd";
import { CalendarOutlined, FileTextOutlined } from "@ant-design/icons";
import { EstructuraCarga } from "../../types/cargaDatos";
import useSubidas from "./hooks/useSubidas";
import EncabezadoCarga from "./components/EncabezadoCarga";
import PanelSubida from "./components/PanelSubida";
import ResumenCarga from "./components/ResumenCarga";
import { BALANCES } from "./utils/carga";

/** Balances SEPS: B11 mensual (proyección econométrica) y B13 diario (posición diaria). */
const CargarBalances: React.FC = () => {
    const [params, setParams] = useSearchParams();
    const [activa, setActiva] = useState<EstructuraCarga>(params.get("estructura") === "B13" ? "B13" : "B11");
    const [refresh, setRefresh] = useState(0);
    const S = useSubidas(() => setRefresh((n) => n + 1));

    const seleccionar = (e: EstructuraCarga) => {
        setActiva(e);
        setParams({ estructura: e }, { replace: true });
    };

    const def = BALANCES.find((b) => b.codigo === activa)!;

    return (
        <div className="space-y-2 p-1">
            <EncabezadoCarga
                icono={<FileTextOutlined />}
                titulo="Cargar Balances"
                descripcion="Balances contables SEPS que usa el motor de proyección (XML o ZIP)"
            />

            <div className="bg-white rounded-2xl p-2 shadow-md border border-gray-100 flex flex-wrap items-center gap-3">
                <Segmented
                    value={activa}
                    onChange={(v) => seleccionar(v as EstructuraCarga)}
                    options={BALANCES.map((b) => ({
                        value: b.codigo,
                        label: (
                            <span className="flex items-center gap-1.5 px-1 text-xs">
                                {b.codigo === "B13" ? <CalendarOutlined /> : <FileTextOutlined />}
                                {b.label} ({b.codigo})
                            </span>
                        ),
                    }))}
                />
                <span className="text-[11px] text-slate-400">{def.descripcion}</span>
            </div>

            {activa === "B13" && (
                <Alert
                    type="info"
                    showIcon
                    message={
                        <span className="text-xs">
                            Cada día subido reemplaza al simulado. Los saldos nuevos dejan sin vigencia la selección de modelos de la
                            posición diaria hasta que se vuelva a elegir (la selección nocturna lo hace si está habilitada).
                        </span>
                    }
                />
            )}

            <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
                <div className="lg:order-2">
                    <ResumenCarga estructura={activa} refreshKey={refresh} unidad={activa === "B13" ? "día" : "corte"} />
                </div>
                <div className="lg:order-1 lg:col-span-2">
                    <PanelSubida
                        key={activa}
                        codigo={activa}
                        titulo={`Balance ${def.label.toLowerCase()}`}
                        descripcion={`Un archivo por ${def.periodicidad}; el RUC del archivo debe ser el de la cooperativa.`}
                        estado={S.de(activa)}
                        onCambiar={(f) => S.setFiles(activa, f)}
                        onNueva={() => S.nuevaCarga(activa)}
                        onSubir={() => S.subir(activa)}
                    />
                </div>
            </div>
        </div>
    );
};

export default CargarBalances;
