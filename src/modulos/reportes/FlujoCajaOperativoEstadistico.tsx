import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Select, Spin, Tabs } from "antd";
import { AreaChartOutlined, ExclamationCircleOutlined, ExperimentOutlined, FilterOutlined, FolderOpenOutlined, HistoryOutlined, InfoCircleOutlined,} from "@ant-design/icons";
import useService from "../../hooks/useService";
import { getPeriodos, getReporteProyeccion,} from "../../services/flujoCajaOperativoEstadisticoService";
import { BacktestingResponseDTO, DiagnosticoResponseDTO, Horizonte, PeriodoProyeccionDTO, ProyeccionResponseDTO, SendaResponseDTO,} from "../../types/flujoCajaOperativoEstadistico";
import { COLORES, HORIZONTES, calcularTotales, construirBacktest, construirSenda, fmt, sgn,} from "./flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import FilaKpis, { KpiItem } from "./components/flujoCajaOperativoEstadistico/FilaKpis";
import FlujoProyectado from "./components/flujoCajaOperativoEstadistico/FlujoProyectado";
import Backtesting from "./components/flujoCajaOperativoEstadistico/Backtesting";
import DiagnosticoModelos from "./components/flujoCajaOperativoEstadistico/DiagnosticoModelos";

const FlujoCajaOperativoEstadistico: React.FC = () => {
    // Lista de períodos proyectables (alimenta el Select).
    const { data: periodos } = useService<PeriodoProyeccionDTO[]>(getPeriodos, [], []);

    // Filtros en edición vs. filtros aplicados: el reporte solo se recalcula
    // al presionar "Filtrar", igual que en Reportes/FlujoCajaOperativo.
    const [periodo, setPeriodo] = useState<string | undefined>();
    const [horizonte, setHorizonte] = useState<Horizonte>("M");
    const [appliedHorizonte, setAppliedHorizonte] = useState<Horizonte>("M");

    const [proyeccion, setProyeccion] = useState<ProyeccionResponseDTO | null>(null);
    const [senda, setSenda] = useState<SendaResponseDTO | null>(null);
    const [diagnostico, setDiagnostico] = useState<DiagnosticoResponseDTO | null>(null);
    const [backtesting, setBacktesting] = useState<BacktestingResponseDTO | null>(null);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [tab, setTab] = useState("t1");
    /** Fecha de la corrida ya cargada, para no volver a pedirla sin necesidad. */
    const [fechaCargada, setFechaCargada] = useState<string | null>(null);
    /** true cuando la API no respondió y se están mostrando datos de respaldo. */
    const [esRespaldo, setEsRespaldo] = useState(false);

    /**
     * Carga la corrida del período. La API recibe la fecha de fin de mes y se
     * pide siempre el horizonte de 12 meses: los agregados Mensual/Trimestral/
     * Anual se derivan de esa misma senda sin volver a llamar al backend.
     */
    const cargarPeriodo = useCallback(async (fecha: string) => {
        setCargando(true);
        setError(null);
        try {
            const reporte = await getReporteProyeccion(fecha);
            setProyeccion(reporte.proyeccion);
            setSenda(reporte.senda);
            setDiagnostico(reporte.diagnostico);
            setBacktesting(reporte.backtesting);
            setEsRespaldo(reporte.esRespaldo);
            setFechaCargada(fecha);
        } catch (e: any) {
            setProyeccion(null);
            setSenda(null);
            setDiagnostico(null);
            setBacktesting(null);
            setEsRespaldo(false);
            setFechaCargada(null);
            setError(
                e?.response?.data?.message ||
                "No se pudo obtener la proyección. Verifique que exista una corrida generada para el período seleccionado."
            );
        } finally {
            setCargando(false);
        }
    }, []);

    /** Al llegar la lista, se preselecciona y carga el período más reciente. */
    useEffect(() => {
        if (periodos?.length && !periodo) {
            const ultimo = periodos[periodos.length - 1];
            setPeriodo(ultimo.periodo);
            cargarPeriodo(ultimo.fecha);
        }
    }, [periodos, periodo, cargarPeriodo]);

    const handleFiltrar = () => {
        const meta = periodos?.find((x) => x.periodo === periodo);
        if (!meta) return;
        setAppliedHorizonte(horizonte);
        // El horizonte solo rebana la senda que ya vino en la corrida, así que
        // únicamente se vuelve a pedir al backend si cambió el período (o si la
        // carga anterior falló y hay que reintentarla).
        if (meta.fecha !== fechaCargada) cargarPeriodo(meta.fecha);
    };

    /** Período anterior al actual, que ya ocurrió y por tanto admite contraste. */
    const periodoConBacktest = useMemo(() => {
        if (!periodos?.length) return undefined;
        const actual = periodos.findIndex((x) => x.periodo === periodo);
        return actual > 0 ? periodos[actual - 1] : undefined;
    }, [periodos, periodo]);

    const irAPeriodoConBacktest = () => {
        if (!periodoConBacktest) return;
        setPeriodo(periodoConBacktest.periodo);
        setHorizonte("M");
        setAppliedHorizonte("M");
        cargarPeriodo(periodoConBacktest.fecha);
    };

    const totales = useMemo(() => calcularTotales(proyeccion, appliedHorizonte), [proyeccion, appliedHorizonte]);
    const sendaAgregada = useMemo(() => construirSenda(senda), [senda]);
    const backtest = useMemo(() => construirBacktest(proyeccion, backtesting), [proyeccion, backtesting]);

    // Los cinco indicadores viven fuera de <Tabs> para que permanezcan
    // visibles al cambiar de pestaña.
    const kpis = useMemo<KpiItem[]>(
        () => [
            {
                label: "Saldo inicial",
                valor: fmt(totales.saldoInicial),
                pie: proyeccion ? `Fondos disponibles al ${proyeccion.corte}` : "—",
                borde: COLORES.neutro,
                clasePie: "text-slate-400",
            },
            {
                label: "Total entradas",
                valor: fmt(totales.totalEntradas),
                pie: `${totales.entradas.length} rubros proyectados`,
                borde: COLORES.entrada,
                clasePie: "text-emerald-600",
            },
            {
                label: "Total salidas",
                valor: fmt(totales.totalSalidas),
                pie: `${totales.salidas.length} rubros proyectados`,
                borde: COLORES.salida,
                clasePie: "text-red-500",
            },
            {
                label: "Flujo neto",
                valor: sgn(totales.neto),
                pie: `±${fmt(totales.sigmaNeto)} al 80% de confianza`,
                borde: COLORES.neutro,
                clasePie: totales.neto >= 0 ? "text-emerald-600" : "text-red-500",
            },
            {
                label: "Saldo final estimado",
                valor: fmt(totales.saldoFinal),
                pie: `${totales.variacionPct.toFixed(2)}% frente al inicial`,
                borde: COLORES.neutro,
                clasePie: totales.variacionPct >= 0 ? "text-emerald-600" : "text-red-500",
            },
        ],
        [totales, proyeccion]
    );

    const items = [
        {
            key: "t1",
            label: (
                <span className="fcoe-tab-label">
                    <AreaChartOutlined /> Flujo Proyectado
                </span>
            ),
            children: proyeccion ? (
                <FlujoProyectado
                    proyeccion={proyeccion}
                    senda={sendaAgregada}
                    horizonte={appliedHorizonte}
                    totales={totales}
                />
            ) : null,
        },
        {
            key: "t2",
            label: (
                <span className={`fcoe-tab-label ${proyeccion?.tieneBacktest ? "" : "opacity-60"}`}>
                    <HistoryOutlined /> Backtesting
                </span>
            ),
            children: proyeccion ? (
                <Backtesting
                    proyeccion={proyeccion}
                    backtest={backtest}
                    onVerPeriodoConBacktest={irAPeriodoConBacktest}
                    periodoConBacktest={periodoConBacktest?.etiqueta}
                />
            ) : null,
        },
        {
            key: "t3",
            label: (
                <span className="fcoe-tab-label">
                    <ExperimentOutlined /> Diagnóstico de Modelos
                </span>
            ),
            children: diagnostico ? <DiagnosticoModelos diagnostico={diagnostico} /> : null,
        },
    ];

    return (
        <div className="space-y-2 p-1 fcoe-modulo">
            <style>{`
                /* Filas especiales de las tablas de flujo y backtesting */
                .fcoe-modulo .fcoe-seccion > td,
                .fcoe-modulo .fcoe-seccion:hover > td { background: #f1f5f9 !important; }
                .fcoe-modulo .fcoe-subtotal > td,
                .fcoe-modulo .fcoe-subtotal:hover > td { background: #f8fafc !important; }
                .fcoe-modulo .fcoe-neto > td,
                .fcoe-modulo .fcoe-neto:hover > td { background: #0f172a !important; border-color: #0f172a !important; }

                /* Pestañas clásicas sobre una franja gris que ocupa todo el ancho
                   del panel: desde el borde izquierdo de los KPI hasta el borde
                   derecho de la tabla. La activa es blanca y se funde con el
                   contenido de abajo, como una carpeta. */
                .fcoe-tabs .ant-tabs-nav {
                    margin: 0 !important;
                    padding: 6px 8px 0 8px;
                    background: #f1f5f9;
                    border: 1px solid #e2e8f0;
                    border-bottom-color: #cbd5e1;
                    border-radius: 10px 10px 0 0;
                }
                .fcoe-tabs .ant-tabs-nav::before { border: none !important; }
                .fcoe-tabs .ant-tabs-ink-bar { display: none !important; }
                .fcoe-tabs .ant-tabs-nav-wrap { overflow-x: auto; scrollbar-width: none; }
                .fcoe-tabs .ant-tabs-nav-wrap::-webkit-scrollbar { display: none; }
                .fcoe-tabs .ant-tabs-nav-list { gap: 2px; }
                .fcoe-tabs .ant-tabs-tab {
                    margin: 0 0 -1px 0 !important;
                    padding: 7px 16px !important;
                    border: 1px solid transparent;
                    border-bottom: none;
                    border-radius: 8px 8px 0 0;
                    background: transparent;
                    transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
                }
                .fcoe-tabs .ant-tabs-tab .ant-tabs-tab-btn { color: #64748b; transition: color 0.2s ease; }
                .fcoe-tab-label {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11.5px;
                    font-weight: 600;
                    letter-spacing: 0.01em;
                    white-space: nowrap;
                }
                /* Hover: la pestaña inactiva se aclara y se insinúa su contorno */
                .fcoe-tabs .ant-tabs-tab:not(.ant-tabs-tab-active):hover {
                    background: #ffffff99;
                    border-color: #e2e8f0;
                }
                .fcoe-tabs .ant-tabs-tab:not(.ant-tabs-tab-active):hover .ant-tabs-tab-btn { color: #2563eb; }
                /* Activa: blanca, tapa la línea inferior y lleva acento azul arriba */
                .fcoe-tabs .ant-tabs-tab.ant-tabs-tab-active {
                    background: #ffffff;
                    border-color: #cbd5e1;
                    box-shadow: inset 0 2px 0 0 #2563eb;
                }
                .fcoe-tabs .ant-tabs-tab.ant-tabs-tab-active .ant-tabs-tab-btn,
                .fcoe-tabs .ant-tabs-tab.ant-tabs-tab-active:hover .ant-tabs-tab-btn {
                    color: #1d4ed8 !important;
                    font-weight: 700;
                }
                .fcoe-tabs .ant-tabs-tab:focus-visible {
                    outline: 2px solid #93c5fd;
                    outline-offset: -2px;
                }
                /* El contenido arranca pegado a la franja, sin salto */
                .fcoe-tabs .ant-tabs-content-holder { padding-top: 10px; }

                /* Botón Filtrar: mismo color y mismo hover de Ant Design,
                   solo mejor presencia (ancho mínimo, tipografía y relieve) */
                .fcoe-modulo .fcoe-btn-filtrar {
                    min-width: 116px;
                    padding-inline: 18px;
                    font-weight: 600;
                    font-size: 12px;
                    letter-spacing: 0.02em;
                    box-shadow: 0 2px 6px rgba(22, 119, 255, 0.25);
                    transition: box-shadow 0.2s ease, transform 0.15s ease;
                }
                .fcoe-modulo .fcoe-btn-filtrar:hover { box-shadow: 0 4px 10px rgba(22, 119, 255, 0.3); }
                .fcoe-modulo .fcoe-btn-filtrar:active { transform: translateY(1px); box-shadow: 0 1px 3px rgba(22, 119, 255, 0.25); }
                .fcoe-modulo .fcoe-btn-filtrar .anticon { font-size: 13px; }

                /* Pantallas pequeñas: celdas más compactas y sin partir cifras */
                @media (max-width: 767px) {
                    .fcoe-modulo .ant-table-thead > tr > th,
                    .fcoe-modulo .ant-table-tbody > tr > td { padding: 6px 8px !important; }
                    .fcoe-modulo .ant-table-thead > tr > th { font-size: 9px !important; }
                    /* Las cifras no se parten; el nombre del rubro sí puede fluir */
                    .fcoe-modulo .ant-table-tbody > tr > td:not(:first-child) { white-space: nowrap; }
                    /* Las pestañas se desplazan en vez de encimarse */
                    .fcoe-tabs .ant-tabs-nav { padding: 5px 6px 0 6px; }
                    .fcoe-tabs .ant-tabs-tab { padding: 6px 10px !important; }
                    .fcoe-tab-label { font-size: 10.5px; gap: 5px; }
                }
            `}</style>
            {/* Encabezado */}
            <div className="bg-white rounded-2xl p-3 shadow-sm hover:shadow-md border border-slate-100 border-l-8 border-l-blue-600 flex flex-col md:flex-row md:items-center md:justify-between gap-2 transition-all duration-300">
                <div className="flex items-center space-x-2">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-2 rounded-xl flex items-center justify-center shadow-inner border border-blue-200/50">
                        <FolderOpenOutlined className="text-blue-600 text-lg" />
                    </div>
                    <div className="space-y-0.5">
                        <h1 className="text-base md:text-lg font-black text-slate-800 tracking-tight leading-none">
                            Flujo de Caja Operativo Estadístico
                        </h1>
                        <p className="text-[10px] text-slate-400 font-medium">
                            Proyección estadística del flujo operativo, backtesting y diagnóstico de modelos
                        </p>
                    </div>
                </div>
            </div>

            {/* Filtros */}
            <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100 space-y-2">
                {/* En pantallas pequeñas todo se apila a ancho completo; desde sm
                    los filtros van en línea y el bloque de acción a la derecha. */}
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 sm:gap-1.5">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-2 sm:gap-1.5">
                        <div className="flex flex-col gap-0.5">
                            <label className="text-[9px] font-semibold text-slate-400 uppercase">Período a proyectar</label>
                            <Select
                                placeholder="Seleccione período..."
                                className="h-10 w-full sm:w-[170px]"
                                styles={{ popup: { root: { borderRadius: "8px" } } }}
                                value={periodo}
                                onChange={(val) => setPeriodo(val)}
                            >
                                {(periodos || []).map((p) => (
                                    <Select.Option key={p.periodo} value={p.periodo}>
                                        {p.etiqueta}
                                    </Select.Option>
                                ))}
                            </Select>
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <label className="text-[9px] font-semibold text-slate-400 uppercase">Horizonte</label>
                            <Select
                                placeholder="Seleccione horizonte..."
                                className="h-10 w-full sm:w-[150px]"
                                styles={{ popup: { root: { borderRadius: "8px" } } }}
                                value={horizonte}
                                onChange={(val) => setHorizonte(val)}
                            >
                                {HORIZONTES.map((h) => (
                                    <Select.Option key={h.value} value={h.value}>
                                        {h.label}
                                    </Select.Option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="flex flex-col items-stretch sm:items-end gap-1.5 sm:gap-1">
                        {proyeccion && (
                            <span className="text-[10px] font-mono text-slate-400 text-center sm:text-right">
                                corte contable {proyeccion.corte} · {proyeccion.nCortes} cortes
                            </span>
                        )}
                        <Button
                            type="primary"
                            icon={<FilterOutlined />}
                            onClick={handleFiltrar}
                            className="fcoe-btn-filtrar h-10 rounded-lg w-full sm:w-auto"
                            size="small"
                            loading={cargando}
                        >
                            Filtrar
                        </Button>
                    </div>
                </div>

                {/* Aviso de datos de respaldo: la API no respondió */}
                {esRespaldo && (
                    <div className="flex items-start gap-1.5 bg-red-50 p-2 rounded-xl border border-red-200 text-[9.5px] text-red-700 leading-relaxed">
                        <ExclamationCircleOutlined className="text-red-500 mt-0.5" />
                        <div>
                            <b>Datos de demostración.</b> No se pudo conectar con el servicio de proyecciones, así que la
                            pantalla está mostrando una copia de respaldo. <b>Estas cifras no reflejan el estado actual</b>;
                            vuelva a filtrar cuando el servicio esté disponible.
                        </div>
                    </div>
                )}

                {/* Nota metodológica */}
                {proyeccion && (
                    <div className="flex items-start gap-1.5 bg-amber-50/60 p-2 rounded-xl border border-amber-100 text-[9.5px] text-slate-600 leading-relaxed">
                        <InfoCircleOutlined className="text-amber-500 mt-0.5" />
                        <div>
                            <b>Base de cálculo:</b> balances mensuales de la institución. Proyectar{" "}
                            {proyeccion.etiquetas[appliedHorizonte]} usa datos hasta <b>{proyeccion.corte}</b> —{" "}
                            {proyeccion.nCortes} cortes. Las cifras son proyecciones estadísticas, no valores realizados.{" "}
                            <b>Depuraciones aplicadas:</b> los gastos operativos excluyen depreciaciones y amortizaciones
                            —cargos sin desembolso— y los impuestos, que se proyectan aparte. Los desembolsos se derivan de la
                            cartera bruta, sin movimientos de provisión.
                        </div>
                    </div>
                )}
            </div>

            {/* Indicadores permanentes */}
            <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100 space-y-2">
                <FilaKpis items={kpis} />

                {/* Contenido con pestañas */}
                {cargando && !proyeccion ? (
                    <div className="flex flex-col justify-center items-center gap-2 py-10">
                        <Spin size="large" />
                        <span className="text-[10px] text-slate-400">Cargando proyección...</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center gap-2 py-10 px-4 text-center">
                        <ExclamationCircleOutlined className="text-2xl text-red-400" />
                        <div className="text-[11px] font-semibold text-slate-700">No se pudo cargar la proyección</div>
                        <div className="text-[10px] text-slate-500 max-w-md leading-relaxed">{error}</div>
                    </div>
                ) : proyeccion ? (
                    <Spin spinning={cargando}>
                        <Tabs activeKey={tab} onChange={setTab} items={items} className="fcoe-tabs" />
                    </Spin>
                ) : (
                    <div className="text-center py-8 text-slate-500 text-[10px] font-medium">
                        No existen datos. Seleccione un período y presione Filtrar.
                    </div>
                )}
            </div>
        </div>
    );
};

export default FlujoCajaOperativoEstadistico;
