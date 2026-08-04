import React, { useMemo } from "react";
import { Table } from "antd";
import type { ColumnType } from "antd/es/table";
import { ExperimentOutlined, SafetyCertificateOutlined, TableOutlined } from "@ant-design/icons";
import {
    DiagnosticoResponseDTO,
    DiagnosticoRubroDTO,
    NivelConfianza,
} from "../../../../types/flujoCajaOperativoEstadistico";
import { COLORES, conf } from "../../flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import { PuntoDeQuiebre, usePuntosDeQuiebre } from "../../flujoCajaOperativoEstadistico/utils/usePuntosDeQuiebre";
import { Nota, Panel, TagConfianza, TagModelo } from "./Panel";

interface Props {
    diagnostico: DiagnosticoResponseDTO;
}

/** Observaciones mínimas que exige un SARIMAX estacional con exógenas. */
const MINIMO_SARIMAX = 72;

const NIVELES: NivelConfianza[] = ["Alta", "Media", "Baja"];

const COLOR_NIVEL: Record<NivelConfianza, string> = {
    Alta: COLORES.entrada,
    Media: COLORES.alerta,
    Baja: COLORES.salida,
};

const DiagnosticoModelos: React.FC<Props> = ({ diagnostico }) => {
    const screens = usePuntosDeQuiebre();

    const rubros = useMemo(
        () => [...diagnostico.rubros].sort((a, b) => (a.mase ?? 9) - (b.mase ?? 9)),
        [diagnostico.rubros]
    );

    /** Celda de MASE de un candidato; el ganador va resaltado. */
    const celdaMase = (valor: number | null, esGanador: boolean) => {
        if (valor === null) return <span className="text-[10px] font-mono text-slate-400">—</span>;
        return (
            <span
                className={`text-[10px] font-mono ${esGanador ? "font-bold text-emerald-600" : "text-slate-400"}`}
            >
                {valor.toFixed(3)}
            </span>
        );
    };

    // En pantallas pequeñas queda Rubro · Ganador · Confianza, que es la
    // lectura mínima útil; las métricas aparecen conforme hay más ancho.
    const especificaciones: { desde?: PuntoDeQuiebre; col: ColumnType<DiagnosticoRubroDTO> }[] = [
        {
            col: {
                title: "Rubro",
                dataIndex: "rubro",
                key: "rubro",
                width: screens.md ? 220 : 118,
                fixed: screens.md ? "left" : undefined,
                render: (texto: string, r) => (
                    <div className="leading-tight">
                        <div className="text-[10px] font-medium text-slate-700">{texto}</div>
                        <div className="text-[8.5px] font-mono text-slate-400">{r.cuentas}</div>
                    </div>
                ),
            },
        },
        {
            desde: "xl",
            col: {
                title: "Obs.",
                dataIndex: "nObs",
                key: "nObs",
                align: "right",
                render: (v: number) => <span className="text-[10px] font-mono text-slate-400">{v}</span>,
            },
        },
        {
            desde: "lg",
            col: {
                title: "AutoETS",
                key: "ets",
                align: "right",
                render: (_, r) => celdaMase(r.maseAutoETS, r.modeloGanador === "AutoETS"),
            },
        },
        {
            desde: "lg",
            col: {
                title: "AutoARIMA",
                key: "arima",
                align: "right",
                render: (_, r) => celdaMase(r.maseAutoARIMA, r.modeloGanador === "AutoARIMA"),
            },
        },
        {
            desde: "lg",
            col: {
                title: "Ingenua est.",
                key: "naive",
                align: "right",
                render: (_, r) => celdaMase(r.maseSeasonalNaive, r.modeloGanador === "SeasonalNaive"),
            },
        },
        {
            col: {
                title: "Ganador",
                key: "ganador",
                align: "center",
                render: (_, r) => <TagModelo modelo={r.modeloGanador} />,
            },
        },
        {
            desde: "xl",
            col: {
                title: "sMAPE",
                dataIndex: "smape",
                key: "smape",
                align: "right",
                render: (v: number | null) => (
                    <span className="text-[10px] font-mono text-slate-400">{v === null ? "—" : `${v.toFixed(1)}%`}</span>
                ),
            },
        },
        {
            desde: "md",
            col: {
                title: "Ljung-Box",
                dataIndex: "ljungBoxP",
                key: "ljungBoxP",
                align: "right",
                render: (v: number | null) => (
                    <span className={`text-[10px] font-mono ${v !== null && v < 0.05 ? "text-red-500 font-semibold" : "text-slate-400"}`}>
                        {v === null ? "—" : v.toFixed(3)}
                    </span>
                ),
            },
        },
        {
            col: {
                title: "Confianza",
                key: "confianza",
                align: "center",
                render: (_, r) => <TagConfianza confianza={conf(r)} />,
            },
        },
    ];

    const columnas: ColumnType<DiagnosticoRubroDTO>[] = especificaciones
        .filter((e) => !e.desde || screens[e.desde])
        .map((e) => e.col);

    const ciclosCompletos = Math.floor(diagnostico.nCortes / 12);

    return (
        <div className="space-y-2">
            {/* Selección de modelo */}
            <Panel
                titulo="Selección de modelo por rubro"
                subtitulo="Validación cruzada de origen móvil · 12 ventanas · horizonte de 1 período"
                icono={<TableOutlined />}
                sinPadding
            >
                <Table
                    dataSource={rubros}
                    columns={columnas}
                    rowKey="rubro"
                    size="small"
                    pagination={false}
                    scroll={screens.md ? { x: "max-content" } : undefined}
                    locale={{ emptyText: "No hay diagnóstico disponible" }}
                />
                <div className="px-3 pb-3">
                    <Nota>
                        <b>MASE</b> escala el error medio absoluto contra el de un modelo ingenuo. Por debajo de 1 el modelo
                        aporta; por encima no supera a la referencia. Es la métrica que permite comparar rubros de magnitudes
                        muy distintas.
                        <br />
                        <br />
                        <b>Ljung-Box</b> contrasta si los residuos conservan estructura. Un p-valor menor a 0,05 indica que el
                        modelo dejó señal sin capturar.
                        <br />
                        <br />
                        <b>sMAPE</b> pierde sentido en series que cruzan el cero — por eso aparece elevado en las captaciones
                        netas, cuyo signo alterna. En esos rubros hay que leer el MASE.
                    </Nota>
                </div>
            </Panel>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                {/* Restricción muestral */}
                <Panel
                    titulo="Restricción muestral"
                    subtitulo="Por qué AutoETS y no SARIMAX"
                    icono={<ExperimentOutlined />}
                    tono="bg-amber-50 text-amber-600"
                >
                    <div className="text-[10.5px] text-slate-600 leading-relaxed">
                        Con estacionalidad mensual, un SARIMAX(1,1,1)(1,1,1)₁₂ estima cinco parámetros y la diferenciación
                        estacional consume doce observaciones. La regla de 10 a 15 observaciones por parámetro pide{" "}
                        <b>72 como piso y 96 a 120 para estar cómodo</b>. Cada variable exógena suma unas 12 más.
                        <br />
                        <br />
                        Esta base tiene <b>{diagnostico.nCortes} observaciones — {ciclosCompletos} ciclos estacionales</b>. Un
                        ETS amortiguado estima muchos menos parámetros y resulta más robusto en series cortas. Por eso se
                        corren ambos y decide la validación cruzada, no la preferencia.
                    </div>
                    <div className="flex gap-6 mt-4">
                        {[
                            { label: "Observaciones", valor: diagnostico.nCortes, alerta: false },
                            { label: "Ciclos completos", valor: ciclosCompletos, alerta: false },
                            { label: "Mínimo SARIMAX", valor: MINIMO_SARIMAX, alerta: true },
                        ].map((x) => (
                            <div key={x.label}>
                                <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{x.label}</div>
                                <div
                                    className={`text-[17px] font-mono font-medium mt-0.5 ${x.alerta ? "text-red-500" : "text-slate-800"}`}
                                >
                                    {x.valor}
                                </div>
                            </div>
                        ))}
                    </div>
                    <Nota>
                        Nivel de degradación declarado: <b>{diagnostico.degradacion.nivel}</b> — {diagnostico.degradacion.nota}
                    </Nota>
                </Panel>

                {/* Resumen de calidad */}
                <Panel
                    titulo="Resumen de calidad"
                    subtitulo="Distribución de la confianza por rubro"
                    icono={<SafetyCertificateOutlined />}
                    tono="bg-emerald-50 text-emerald-600"
                >
                    {NIVELES.map((nivel) => {
                        const lista = rubros.filter((r) => conf(r).nivel === nivel);
                        const pct = rubros.length ? (100 * lista.length) / rubros.length : 0;
                        return (
                            <div key={nivel} className="mb-3">
                                <div className="flex justify-between items-baseline mb-1">
                                    <span className="text-[10.5px] font-medium text-slate-700">{nivel}</span>
                                    <span className="text-[10px] font-mono text-slate-400">
                                        {lista.length} de {rubros.length}
                                    </span>
                                </div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full"
                                        style={{ width: `${pct}%`, background: COLOR_NIVEL[nivel] }}
                                    />
                                </div>
                                <div className="text-[9px] text-slate-400 mt-1 leading-relaxed">
                                    {lista.map((r) => r.rubro).join(" · ") || "—"}
                                </div>
                            </div>
                        );
                    })}
                    <Nota>
                        El semáforo mide <b>capacidad predictiva relativa al tamaño de cada serie</b>, no magnitud en dólares.
                        Un rubro pequeño y errático marca confianza baja pero aporta poco al error total. Conviene leerlo junto
                        a la contribución al error de la pestaña de backtesting: lo que debe alarmar es un rubro{" "}
                        <b>poco predecible y grande</b>.
                    </Nota>
                </Panel>
            </div>
        </div>
    );
};

export default DiagnosticoModelos;
