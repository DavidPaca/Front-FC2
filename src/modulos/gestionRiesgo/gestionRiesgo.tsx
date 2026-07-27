import React, { useEffect, useMemo, useState } from "react";
import { Tabs, Spin } from "antd";
import { DatabaseOutlined, SlidersOutlined, CalculatorOutlined, SafetyCertificateOutlined, FolderOpenOutlined } from "@ant-design/icons";
import Swal from "sweetalert2";
import useService from "../../hooks/useService";
import { getAgenciasRiesgo, guardarCupos, construirVistaCupos } from "../../services/gestionRiesgoService";
import { AgenciaRiesgoDTO, GlobalParams, OverrideItem, OverrideAgenciaDTO } from "../../types/gestionRiesgo";
import { buildMoResults } from "./utils/millerOrr";
import DatosModelo from "./components/DatosModelo";
import SupuestosParametros from "./components/SupuestosParametros";
import CuposOficina from "./components/CuposOficina";
import ExposicionRiesgo from "./components/ExposicionRiesgo";

const DEFAULT_GLOBALS: GlobalParams = { b: 25, i: 0.038, Lbase: 200000, scale: 1.0 };

const toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true,
});

const GestionRiesgo: React.FC = () => {
    const [agencias, setAgencias] = useState<AgenciaRiesgoDTO[]>([]);
    const [balances, setBalances] = useState<number[]>([]);
    const [overrides, setOverrides] = useState<OverrideItem[]>([]);
    const [globals, setGlobals] = useState<GlobalParams>(DEFAULT_GLOBALS);

    const { data: dataAgencias, isLoading } = useService<AgenciaRiesgoDTO[]>(getAgenciasRiesgo, [], []);

    // Inicializa saldos y overrides cuando llegan las agencias
    useEffect(() => {
        if (dataAgencias && dataAgencias.length) {
            setAgencias(dataAgencias);
            setBalances(dataAgencias.map((a) => a.bal));
            setOverrides(dataAgencias.map(() => ({ sig2: null, L: null })));
        }
    }, [dataAgencias]);

    // Recálculo reactivo (equivale a recalcAll() del mockup)
    const moResults = useMemo(
        () => buildMoResults(agencias, balances, overrides, globals),
        [agencias, balances, overrides, globals]
    );

    const handleBalanceChange = (idx: number, value: number) => {
        setBalances((prev) => {
            const next = [...prev];
            next[idx] = value;
            return next;
        });
    };

    // Guardado explícito (Opción A): el recálculo es en vivo; persistir es opcional.
    const handleGuardar = async () => {
        const overridesDTO: OverrideAgenciaDTO[] = agencias.map((a, i) => ({
            agenciaID: a.agenciaID,
            sig2: overrides[i]?.sig2 ?? null,
            L: overrides[i]?.L ?? null,
        }));
        const saldos = agencias.map((a, i) => ({ agenciaID: a.agenciaID, saldo: balances[i] ?? a.bal }));
        const vista = construirVistaCupos(agencias, { parametros: globals, overrides: overridesDTO, saldos });
        const res = await guardarCupos({ parametros: globals, overrides: overridesDTO, cupos: vista.cupos });
        toast.fire({
            icon: res.guardado ? "success" : "error",
            title: res.guardado ? "Cálculos guardados correctamente" : "No se pudieron guardar los cálculos",
        });
    };

    const items = [
        {
            key: "t1",
            label: (<span className="flex items-center gap-1.5 text-[11px]"><DatabaseOutlined /> Datos del Modelo</span>),
            children: <DatosModelo agencias={agencias} />,
        },
        {
            key: "t2",
            label: (<span className="flex items-center gap-1.5 text-[11px]"><SlidersOutlined /> Supuestos y Parámetros</span>),
            children: <SupuestosParametros agencias={agencias} globals={globals} setGlobals={setGlobals} overrides={overrides} setOverrides={setOverrides} />,
        },
        {
            key: "t3",
            label: (<span className="flex items-center gap-1.5 text-[11px]"><CalculatorOutlined /> Cupos por Oficina</span>),
            children: <CuposOficina moResults={moResults} onBalanceChange={handleBalanceChange} onGuardar={handleGuardar} />,
        },
        {
            key: "t4",
            label: (<span className="flex items-center gap-1.5 text-[11px]"><SafetyCertificateOutlined /> Exposición al Riesgo</span>),
            children: <ExposicionRiesgo agencias={agencias} moResults={moResults} />,
        },
    ];

    return (
        <div className="space-y-2 p-1">
            {/* Encabezado */}
            <div className="bg-white rounded-2xl p-3 shadow-sm hover:shadow-md border border-slate-100 border-l-8 border-l-blue-600 flex flex-col md:flex-row md:items-center md:justify-between gap-2 transition-all duration-300">
                <div className="flex items-center space-x-2">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-2 rounded-xl flex items-center justify-center shadow-inner border border-blue-200/50">
                        <FolderOpenOutlined className="text-blue-600 text-lg" />
                    </div>
                    <div className="space-y-0.5">
                        <h1 className="text-base md:text-lg font-black text-slate-800 tracking-tight leading-none">
                            Gestión de Riesgo de Liquidez
                        </h1>
                        <p className="text-[10px] text-slate-400 font-medium">
                            Cupos de oficinas mediante el modelo Miller-Orr
                        </p>
                    </div>
                </div>
            </div>

            {/* Contenido con pestañas */}
            <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100">
                {isLoading && !agencias.length ? (
                    <div className="flex justify-center items-center py-10">
                        <Spin size="large" tip="Cargando agencias..." />
                    </div>
                ) : (
                    <Tabs defaultActiveKey="t1" items={items} className="gestion-riesgo-tabs" />
                )}
            </div>
        </div>
    );
};

export default GestionRiesgo;
