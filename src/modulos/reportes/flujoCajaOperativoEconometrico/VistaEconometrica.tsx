import React, { useEffect, useMemo, useState } from "react";
import { Alert, Button, Segmented, Select, Spin, Tabs, Tag, Tooltip } from "antd";
import { ExperimentOutlined, InfoCircleOutlined, LineChartOutlined, ReloadOutlined, TableOutlined } from "@ant-design/icons";
import { getCortesMotor, mensajeErrorMotor } from "../../../services/motorFCService";
import { BaseRubros, HorizonteMotor, MotorFCCortesDTO } from "../../../types/motorFC";
import useProyeccionesMotor, { EstadoProyeccion } from "./hooks/useProyeccionesMotor";
import ProyeccionMotor from "./components/ProyeccionMotor";
import BacktestingMotor from "./components/BacktestingMotor";
import DiagnosticoMotor from "./components/DiagnosticoMotor";
import { EstilosEcon, Vacio } from "./components/ui";
import { BASES, HORIZONTES, fechaCorta, finDeMes, periodoDeCorte } from "./utils/econometrico";

type SubVista = "proyeccion" | "backtesting" | "diagnostico";

const SUBVISTAS: { key: SubVista; label: string; icono: React.ReactNode }[] = [
    { key: "proyeccion", label: "Proyección", icono: <TableOutlined /> },
    { key: "backtesting", label: "Backtesting", icono: <LineChartOutlined /> },
    { key: "diagnostico", label: "Diagnóstico de modelos", icono: <ExperimentOutlined /> },
];

const HORIZONTES_CORTOS: { value: HorizonteMotor; label: string }[] = [
    { value: "MENSUAL", label: "Mes" },
    { value: "TRIMESTRAL", label: "Trimestre" },
    { value: "ANUAL", label: "Año" },
];

/** Espera, error o contenido de una proyección del motor. */
const EsperaMotor: React.FC<{ estado?: EstadoProyeccion; reintentar: () => void; children: () => React.ReactNode }> = ({ estado, reintentar, children }) => {
    if (estado?.error)
        return (
            <Alert
                type="error"
                showIcon
                message={estado.error}
                action={
                    <Button size="small" icon={<ReloadOutlined />} onClick={reintentar}>
                        Reintentar
                    </Button>
                }
            />
        );
    if (!estado?.datos)
        return (
            <div className="flex flex-col justify-center items-center py-10 gap-2">
                <Spin size="large" />
                <span className="text-[11px] text-slate-500 text-center max-w-md">
                    Proyectando. La primera corrida de un corte prueba los cinco modelos en cada rubro y puede tardar uno o dos minutos; las
                    siguientes son inmediatas.
                </span>
            </div>
        );
    return <Spin spinning={estado.cargando}>{children()}</Spin>;
};

const VistaEconometrica: React.FC = () => {
    const [cortes, setCortes] = useState<MotorFCCortesDTO | null>(null);
    const [cargandoCortes, setCargandoCortes] = useState(true);
    const [errorCortes, setErrorCortes] = useState<unknown>(null);

    // Sin useService: su segunda llamada concurrente (StrictMode) devuelve la promesa pendiente sin capturar el error
    useEffect(() => {
        let vigente = true;
        getCortesMotor()
            .then((c) => vigente && setCortes(c))
            .catch((e) => vigente && setErrorCortes(e))
            .finally(() => vigente && setCargandoCortes(false));
        return () => {
            vigente = false;
        };
    }, []);

    const [corte, setCorte] = useState<string | null>(null);
    const [horizonte, setHorizonte] = useState<HorizonteMotor>("MENSUAL");
    const [baseRubros, setBaseRubros] = useState<BaseRubros>("devengado");
    const [sub, setSub] = useState<SubVista>("proyeccion");
    const { obtener, pedir, reintentar, reelegir } = useProyeccionesMotor();

    useEffect(() => {
        if (cortes?.ultimo && corte === null) setCorte(cortes.ultimo);
    }, [cortes]); // eslint-disable-line react-hooks/exhaustive-deps

    const lista = useMemo(() => cortes?.cortes ?? [], [cortes]);
    const siguienteDe = (c: string) => lista.find((x) => x.slice(0, 10) === finDeMes(c, 1)) ?? null;
    const siguiente = corte ? siguienteDe(corte) : null;
    const ultimoConCierre = useMemo(() => [...lista].reverse().find((c) => siguienteDe(c)) ?? null, [lista]); // eslint-disable-line react-hooks/exhaustive-deps

    const mensual = obtener(corte, "MENSUAL", baseRubros);
    const delHorizonte = obtener(corte, horizonte, baseRubros);
    const delSiguiente = obtener(siguiente, "MENSUAL", baseRubros);

    // En serie: la primera proyección de un corte elige modelos y en paralelo se repetiría la elección
    useEffect(() => {
        if (!corte) return;
        if (!mensual?.datos) {
            pedir(corte, "MENSUAL", baseRubros);
            return;
        }
        if (sub === "proyeccion" && horizonte !== "MENSUAL") pedir(corte, horizonte, baseRubros);
        if (sub === "backtesting" && siguiente) pedir(siguiente, "MENSUAL", baseRubros);
    }, [corte, horizonte, baseRubros, sub, siguiente, mensual?.datos, pedir]);

    /** Estado de una proyección que se pide después de la mensual del corte. */
    const trasMensual = (e?: EstadoProyeccion): EstadoProyeccion | undefined => (mensual?.datos ? e ?? { cargando: true } : mensual);
    /** Reintenta la mensual del corte si fue la que falló; si no, la indicada. */
    const reintentarTras = (c: string, h: HorizonteMotor) => () =>
        mensual?.error && corte ? reintentar(corte, "MENSUAL", baseRubros) : reintentar(c, h, baseRubros);

    const opcionesCorte = useMemo(
        () =>
            [...lista].reverse().map((c) => ({
                value: c,
                label: (
                    <span className="text-[11px]">
                        {periodoDeCorte(c)} <span className="text-slate-400">· corte {fechaCorta(c)}</span>
                    </span>
                ),
            })),
        [lista]
    );

    const meses = HORIZONTES.find((h) => h.value === horizonte)?.meses ?? 1;
    const datosMensual = mensual?.datos;

    let cuerpo: React.ReactNode = null;
    if (corte && sub === "proyeccion") {
        cuerpo = (
            <EsperaMotor estado={trasMensual(delHorizonte)} reintentar={reintentarTras(corte, horizonte)}>
                {() => delHorizonte?.datos && <ProyeccionMotor proyeccion={delHorizonte.datos} meses={meses} />}
            </EsperaMotor>
        );
    } else if (corte && sub === "diagnostico") {
        cuerpo = (
            <EsperaMotor estado={mensual} reintentar={() => reintentar(corte, "MENSUAL", baseRubros)}>
                {() => datosMensual && <DiagnosticoMotor proyeccion={datosMensual} />}
            </EsperaMotor>
        );
    } else if (corte && sub === "backtesting" && siguiente) {
        cuerpo = (
            <EsperaMotor estado={trasMensual(delSiguiente)} reintentar={reintentarTras(siguiente, "MENSUAL")}>
                {() => datosMensual && delSiguiente?.datos && <BacktestingMotor proyeccion={datosMensual} siguiente={delSiguiente.datos} />}
            </EsperaMotor>
        );
    } else if (corte && sub === "backtesting") {
        cuerpo = (
            <Vacio titulo={`${periodoDeCorte(corte)} todavía no tiene cierre contable`}>
                <p className="max-w-xl mx-auto mt-1 mb-3 leading-relaxed">
                    El backtesting compara lo proyectado con lo registrado. El último corte cargado es el {fechaCorta(corte)}; el contraste estará
                    disponible cuando se cargue el cierre de {periodoDeCorte(corte).toLowerCase()}.
                </p>
                {ultimoConCierre && (
                    <Button type="primary" onClick={() => setCorte(ultimoConCierre)}>
                        Ver {periodoDeCorte(ultimoConCierre)}
                    </Button>
                )}
            </Vacio>
        );
    }

    return (
        <div className="space-y-2">
            <EstilosEcon />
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
                            <label className="text-[9px] font-semibold text-slate-400 uppercase">Período a proyectar</label>
                            <Select
                                className="h-10 min-w-[250px]"
                                placeholder="Seleccione período..."
                                value={corte ?? undefined}
                                options={opcionesCorte}
                                onChange={setCorte}
                                loading={cargandoCortes}
                            />
                        </div>
                        {sub === "proyeccion" && (
                            <div className="flex flex-col gap-0.5">
                                <label className="text-[9px] font-semibold text-slate-400 uppercase">Horizonte</label>
                                <Segmented className="h-10 flex items-center" value={horizonte} onChange={(v) => setHorizonte(v as HorizonteMotor)} options={HORIZONTES_CORTOS} />
                            </div>
                        )}
                        <div className="flex flex-col gap-0.5">
                            <label className="text-[9px] font-semibold text-slate-400 uppercase flex items-center gap-1">
                                Base de rubros
                                <Tooltip
                                    title={
                                        <div className="space-y-1">
                                            {BASES.map((b) => (
                                                <div key={b.value}>
                                                    <b>{b.label}:</b> {b.ayuda}
                                                </div>
                                            ))}
                                        </div>
                                    }
                                >
                                    <InfoCircleOutlined className="text-slate-400 cursor-help" />
                                </Tooltip>
                            </label>
                            <Select
                                className="h-10 min-w-[130px]"
                                value={baseRubros}
                                onChange={setBaseRubros}
                                options={BASES.map((b) => ({ value: b.value, label: b.label }))}
                            />
                        </div>
                        {corte && (
                            <span className="text-[10px] text-slate-400 pb-3">
                                Corte contable: {fechaCorta(corte)} · {datosMensual ? `${datosMensual.corrida.nCortes} cierres mensuales de historia` : "…"}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {datosMensual && <Tag color="blue">Motor {datosMensual.corrida.motorVersion}</Tag>}
                        <Tooltip title="Vuelve a probar los cinco modelos en cada rubro del corte. Tarda unas doce veces más y solo lo pueden pedir los administradores; úselo después de cargar un balance nuevo.">
                            <Button className="h-10 rounded-lg" icon={<ReloadOutlined />} disabled={!corte || !!mensual?.cargando} onClick={() => corte && reelegir(corte, baseRubros)}>
                                Volver a elegir modelos
                            </Button>
                        </Tooltip>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100 space-y-2">
                {errorCortes != null && (
                    <Alert type="error" showIcon message="No se pudo consultar el motor de proyección" description={mensajeErrorMotor(errorCortes)} />
                )}
                {cuerpo ?? (!errorCortes && <div className="text-center py-6 text-slate-500 text-[10px]">Seleccione el período a proyectar.</div>)}
            </div>
        </div>
    );
};

export default VistaEconometrica;
