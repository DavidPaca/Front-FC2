import React, { useCallback, useEffect, useState } from "react";
import { Button, Result, Skeleton } from "antd";
import { getDashboard, getPeriodosDashboard } from "../../services/dashboardService";
import { DashboardFiltros, DashboardResponseDTO } from "../../types/dashboard";
import { PeriodoProyeccionDTO } from "../../types/flujoCajaOperativoEstadistico";
import EncabezadoDashboard from "./components/EncabezadoDashboard";
import AlertasAtencion from "./components/AlertasAtencion";
import TarjetasKpi from "./components/TarjetasKpi";
import GraficoLiquidez from "./components/GraficoLiquidez";
import DetalleOperativo from "./components/DetalleOperativo";
import ModalExportacion from "./components/ModalExportacion";

const Dashboard: React.FC = () => {
    const [periodos, setPeriodos] = useState<PeriodoProyeccionDTO[]>([]);
    const [filtros, setFiltros] = useState<DashboardFiltros | null>(null);
    const [datos, setDatos] = useState<DashboardResponseDTO | null>(null);
    const [cargando, setCargando] = useState(false);
    const [exportarAbierto, setExportarAbierto] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Períodos con proyección calculada; se abre en el más reciente.
    useEffect(() => {
        getPeriodosDashboard()
            .then((lista) => {
                const ordenados = [...lista].sort((a, b) => b.fecha.localeCompare(a.fecha));
                setPeriodos(ordenados);
                setFiltros({ fechaCorte: ordenados[0]?.fecha ?? "", horizonte: "M" });
            })
            .catch(() => setError("No se pudieron obtener los períodos de corte."));
    }, []);

    const cargar = useCallback(async (f: DashboardFiltros) => {
        setCargando(true);
        setError(null);
        try {
            setDatos(await getDashboard(f));
        } catch (e) {
            setError(e instanceof Error ? e.message : "No se pudo cargar el dashboard.");
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        if (filtros) cargar(filtros);
    }, [filtros, cargar]);

    return (
        <div className="space-y-2 p-1 pb-4">
            <EncabezadoDashboard
                filtros={filtros ?? { fechaCorte: "", horizonte: "M" }}
                periodos={periodos}
                onCambiar={setFiltros}
                onRefrescar={() => filtros && cargar(filtros)}
                onExportar={() => setExportarAbierto(true)}
                cargando={cargando || !filtros}
                puedeExportar={!!datos && !cargando}
                numAgencias={datos ? datos.agencias.datos?.length ?? null : undefined}
                numBovedas={datos ? datos.bovedas.datos?.length ?? null : undefined}
                corte={datos ? datos.proyeccion.datos?.proyeccion.corte ?? null : undefined}
            />

            {error && !datos && (
                <div className="bg-white rounded-xl border border-slate-200">
                    <Result
                        status="warning"
                        title="No se pudo cargar el dashboard"
                        subTitle={error}
                        extra={<Button onClick={() => filtros && cargar(filtros)}>Reintentar</Button>}
                    />
                </div>
            )}

            {!datos && !error && (
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <Skeleton active paragraph={{ rows: 10 }} />
                </div>
            )}

            {datos && (
                <div className={`space-y-2 transition-opacity ${cargando ? "opacity-60" : ""}`}>
                    <AlertasAtencion alertas={datos.alertas} />
                    <TarjetasKpi kpis={datos.kpis} />
                    <GraficoLiquidez fuente={datos.proyeccion} horizonte={datos.horizonte} />
                    <DetalleOperativo datos={datos} />
                </div>
            )}

            {datos && <ModalExportacion abierto={exportarAbierto} onCerrar={() => setExportarAbierto(false)} datos={datos} />}
        </div>
    );
};

export default Dashboard;
