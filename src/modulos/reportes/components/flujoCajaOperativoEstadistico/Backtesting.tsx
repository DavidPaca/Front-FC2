import React, { useMemo } from "react";
import { Button, Table, Tag } from "antd";
import type { ColumnType } from "antd/es/table";
import {
    BarChartOutlined,
    ClockCircleOutlined,
    DotChartOutlined,
    TableOutlined,
    WarningOutlined,
} from "@ant-design/icons";
import {
    BacktestRubroVM,
    BacktestVM,
    ProyeccionResponseDTO,
} from "../../../../types/flujoCajaOperativoEstadistico";
import { COLORES, capitalizar, fmt, sgn } from "../../flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import { PuntoDeQuiebre, usePuntosDeQuiebre } from "../../flujoCajaOperativoEstadistico/utils/usePuntosDeQuiebre";
import { Nota, Panel, TagConfianza } from "./Panel";
import FilaKpis, { KpiItem } from "./FilaKpis";
import DesviacionesChart from "./DesviacionesChart";
import ContribucionErrorChart from "./ContribucionErrorChart";

interface Props {
    proyeccion: ProyeccionResponseDTO;
    backtest: BacktestVM | null;
    /** Salta al período anterior, que sí admite contraste. */
    onVerPeriodoConBacktest?: () => void;
    periodoConBacktest?: string;
}

type TipoFila = "seccion" | "dato" | "subtotal" | "neto";

interface FilaTabla {
    key: string;
    tipo: TipoFila;
    etiqueta: string;
    fila?: BacktestRubroVM;
    proyeccion?: number;
    real?: number;
}

const Backtesting: React.FC<Props> = ({ proyeccion, backtest, onVerPeriodoConBacktest, periodoConBacktest }) => {
    const screens = usePuntosDeQuiebre();

    const filas = useMemo<FilaTabla[]>(() => {
        if (!backtest) return [];
        const rows: FilaTabla[] = [];

        (["E", "S"] as const).forEach((t) => {
            rows.push({
                key: `sec-${t}`,
                tipo: "seccion",
                etiqueta: t === "E" ? "ENTRADAS DE EFECTIVO" : "SALIDAS DE EFECTIVO",
            });
            backtest.orden
                .filter((x) => x.tipo === t)
                .forEach((x) => rows.push({ key: `${t}-${x.rubro}`, tipo: "dato", etiqueta: x.rubro, fila: x }));
            rows.push({
                key: `sub-${t}`,
                tipo: "subtotal",
                etiqueta: t === "E" ? "TOTAL ENTRADAS" : "TOTAL SALIDAS",
                proyeccion: t === "E" ? backtest.entradasProyectado : backtest.salidasProyectado,
                real: t === "E" ? backtest.entradasReal : backtest.salidasReal,
            });
        });

        rows.push({
            key: "neto",
            tipo: "neto",
            etiqueta: "FLUJO NETO",
            proyeccion: backtest.netoProyectado,
            real: backtest.netoReal,
        });

        return rows;
    }, [backtest]);

    // ── Período aún no ocurrido: no hay nada contra qué contrastar ──
    if (!backtest) {
        return (
            <Panel titulo="Backtesting no disponible" icono={<ClockCircleOutlined />} tono="bg-amber-50 text-amber-600">
                <div className="py-8 px-4 text-center max-w-xl mx-auto">
                    <ClockCircleOutlined className="text-3xl text-slate-300" />
                    <div className="text-[13px] font-semibold text-slate-700 mt-3 mb-2">
                        {capitalizar(proyeccion.etiquetas.M)} todavía no ha ocurrido
                    </div>
                    <div className="text-[10.5px] text-slate-500 leading-relaxed">
                        El backtesting contrasta lo proyectado contra lo efectivamente registrado. Para este período aún no
                        existen los saldos reales: el último corte contable cargado es <b>{proyeccion.corte}</b>.
                        <br />
                        <br />
                        Estará disponible cuando se cargue el cierre de {proyeccion.etiquetas.M}. Mientras tanto, la evidencia
                        de calidad del modelo es la validación cruzada de la pestaña de diagnóstico, y el backtesting del
                        período anterior.
                    </div>
                    {onVerPeriodoConBacktest && periodoConBacktest && (
                        <Button size="small" className="mt-4 rounded-lg text-[10px]" onClick={onVerPeriodoConBacktest}>
                            Ver el backtesting de {periodoConBacktest} →
                        </Button>
                    )}
                </div>
            </Panel>
        );
    }

    const coberturaOk = backtest.dentro / backtest.n >= 0.8;

    // En pantallas pequeñas la tabla se reduce a Rubro · Proyectado · Real,
    // que es el contraste esencial; el resto aparece al haber más ancho.
    const especificaciones: { desde?: PuntoDeQuiebre; col: ColumnType<FilaTabla> }[] = [
        {
            col: {
                title: "Rubro",
                dataIndex: "etiqueta",
                key: "etiqueta",
                width: screens.md ? 220 : 118,
                render: (texto: string, fila) => {
                    if (fila.tipo === "seccion") {
                        return <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{texto}</span>;
                    }
                    if (fila.tipo === "neto") return <span className="text-[10px] font-bold text-white">{texto}</span>;
                    if (fila.tipo === "subtotal") return <span className="text-[10px] font-bold text-slate-800">{texto}</span>;
                    return <span className="text-[10px] font-medium text-slate-700">{texto}</span>;
                },
            },
        },
        {
            col: {
                title: "Proyectado",
                key: "proyectado",
                align: "right",
                render: (_, fila) => {
                    const v = fila.fila ? fila.fila.proyeccion : fila.proyeccion ?? 0;
                    if (fila.tipo === "neto") return <span className="text-[10px] font-mono text-white">{sgn(v)}</span>;
                    return <span className="text-[10px] font-mono text-slate-600">{fmt(v)}</span>;
                },
            },
        },
        {
            col: {
                title: "Real",
                key: "real",
                align: "right",
                render: (_, fila) => {
                    const v = fila.fila ? fila.fila.real : fila.real ?? 0;
                    if (fila.tipo === "neto") return <span className="text-[10px] font-mono text-white">{sgn(v)}</span>;
                    return <span className="text-[10px] font-mono font-semibold text-slate-800">{fmt(v)}</span>;
                },
            },
        },
        {
            desde: "md",
            col: {
                title: "Error",
                key: "error",
                align: "right",
                render: (_, fila) => {
                    if (fila.fila) {
                        const fuera = Math.abs(fila.fila.z) > 1.28;
                        return (
                            <span className={`text-[10px] font-mono ${fuera ? "text-red-500 font-semibold" : "text-slate-700"}`}>
                                {sgn(fila.fila.error)}
                            </span>
                        );
                    }
                    if (fila.tipo === "neto") {
                        return <span className="text-[10px] font-mono text-emerald-400 font-semibold">{sgn(backtest.errorNeto)}</span>;
                    }
                    if (fila.proyeccion === undefined || fila.real === undefined) return null;
                    return <span className="text-[10px] font-mono text-slate-700">{sgn(fila.real - fila.proyeccion)}</span>;
                },
            },
        },
        {
            desde: "xl",
            col: {
                title: "σ",
                key: "z",
                align: "right",
                render: (_, fila) =>
                    fila.fila ? (
                        <span className="text-[9.5px] font-mono text-slate-400">
                            {fila.fila.z >= 0 ? "+" : ""}
                            {fila.fila.z.toFixed(2)}
                        </span>
                    ) : null,
            },
        },
        {
            desde: "lg",
            col: {
                title: "Banda 80%",
                key: "banda",
                align: "center",
                render: (_, fila) =>
                    fila.fila ? (
                        <Tag
                            className={`text-[9px] rounded-lg font-semibold px-2 py-0.5 border-none ${fila.fila.dentro ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"
                                }`}
                        >
                            {fila.fila.dentro ? "dentro" : "fuera"}
                        </Tag>
                    ) : null,
            },
        },
        {
            desde: "lg",
            col: {
                title: "Confianza",
                key: "confianza",
                align: "center",
                render: (_, fila) => (fila.fila ? <TagConfianza confianza={fila.fila.confianza} /> : null),
            },
        },
    ];

    const columnas: ColumnType<FilaTabla>[] = especificaciones
        .filter((e) => !e.desde || screens[e.desde])
        .map((e, i, visibles) => ({
            ...e.col,
            onCell: (fila: FilaTabla) => ({
                colSpan: fila.tipo === "seccion" ? (i === 0 ? visibles.length : 0) : 1,
            }),
        }));

    const dosMayores = backtest.orden.length >= 2 ? backtest.orden[0].pct + backtest.orden[1].pct : 0;

    const kpisBacktest: KpiItem[] = [
        {
            label: "Flujo neto proyectado",
            valor: sgn(backtest.netoProyectado),
            pie: `con datos hasta ${proyeccion.corte}`,
            borde: COLORES.neutro,
            claseValor: backtest.netoProyectado >= 0 ? "text-emerald-600" : "text-red-500",
        },
        {
            label: "Flujo neto real",
            valor: sgn(backtest.netoReal),
            pie: "registrado en el cierre",
            borde: COLORES.entrada,
            claseValor: backtest.netoReal >= 0 ? "text-emerald-600" : "text-red-500",
        },
        {
            label: "Error del neto",
            valor: sgn(backtest.errorNeto),
            pie: `${((100 * Math.abs(backtest.errorNeto)) / (backtest.bruto || 1)).toFixed(2)}% del flujo bruto`,
            borde: COLORES.alerta,
        },
        {
            label: "Cobertura intervalo 80%",
            valor: `${backtest.dentro} de ${backtest.n}`,
            pie: `${((100 * backtest.dentro) / backtest.n).toFixed(0)}% observado · 80% teórico`,
            borde: coberturaOk ? COLORES.entrada : COLORES.salida,
            claseValor: coberturaOk ? "text-emerald-600" : "text-red-500",
        },
        {
            label: "Desviación media",
            valor: `${backtest.zAbsPromedio.toFixed(2)} σ`,
            pie: "calibrado sería ≈0,80 · menor implica intervalos anchos",
            borde: COLORES.neutro,
        },
    ];

    return (
        <div className="space-y-2">
            {/* Indicadores del contraste */}
            <FilaKpis items={kpisBacktest} />

            {/* Contraste por rubro */}
            <Panel
                titulo={`Contraste por rubro — ${proyeccion.etiquetas.M}`}
                subtitulo={`Proyectado con datos hasta ${proyeccion.corte}, contra lo efectivamente registrado`}
                icono={<TableOutlined />}
                tono="bg-emerald-50 text-emerald-600"
                sinPadding
            >
                <Table
                    dataSource={filas}
                    columns={columnas}
                    rowKey="key"
                    size="small"
                    pagination={false}
                    scroll={screens.md ? { x: "max-content" } : undefined}
                    rowClassName={(fila) =>
                        fila.tipo === "seccion"
                            ? "fcoe-seccion"
                            : fila.tipo === "subtotal"
                                ? "fcoe-subtotal"
                                : fila.tipo === "neto"
                                    ? "fcoe-neto"
                                    : ""
                    }
                />
            </Panel>

            {/* Diagnóstico gráfico del error */}
            <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] gap-2">
                <Panel
                    titulo="Desviación normalizada por rubro"
                    subtitulo="Error dividido por la sigma del intervalo · la franja verde es el intervalo al 80%"
                    icono={<DotChartOutlined />}
                >
                    <DesviacionesChart filas={backtest.orden} />
                    <Nota>
                        Todo lo que cae dentro de la franja quedó acotado por el intervalo. La desviación media absoluta fue de{" "}
                        <b>{backtest.zAbsPromedio.toFixed(2)}σ</b>, frente a los 0,80 que correspondería a un intervalo bien
                        calibrado: <b>las bandas están anchas</b> en un factor cercano a{" "}
                        {(0.8 / (backtest.zAbsPromedio || 1)).toFixed(1)}. Es el error prudente, pero reduce la utilidad
                        práctica del intervalo.
                    </Nota>
                </Panel>

                <Panel
                    titulo="Contribución al error total"
                    subtitulo="Sobre el error absoluto acumulado de todos los rubros"
                    icono={<BarChartOutlined />}
                    tono="bg-red-50 text-red-500"
                >
                    <ContribucionErrorChart filas={backtest.orden.slice(0, 8)} />
                    <Nota tono="riesgo">
                        <b>Los dos rubros de mayor error concentran {dosMayores.toFixed(1)}% del total.</b> Conviene revisarlos
                        antes que los demás: mejorar el ajuste allí vale más que mejorar todos los restantes juntos.
                    </Nota>
                </Panel>
            </div>

            {/* Efecto de compensación */}
            {/* <Panel
                titulo="Advertencia sobre el efecto de compensación"
                icono={<WarningOutlined />}
                tono="bg-amber-50 text-amber-600"
            >
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                            Suma de errores absolutos
                        </div>
                        <div className="text-[15px] font-mono font-medium text-slate-800 mt-1">{fmt(backtest.totalAbs)}</div>
                    </div>
                    <div>
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                            Error del neto agregado
                        </div>
                        <div className="text-[15px] font-mono font-medium text-slate-800 mt-1">
                            {fmt(Math.abs(backtest.errorNeto))}
                        </div>
                    </div>
                    <div>
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                            Factor de compensación
                        </div>
                        <div className="text-[15px] font-mono font-bold text-amber-500 mt-1">
                            {backtest.factorCompensacion.toFixed(1)}×
                        </div>
                    </div>
                    <div>
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Signo acertado</div>
                        <div className="text-[15px] font-mono font-medium text-slate-800 mt-1">
                            {backtest.signoAcertado} de {backtest.n}
                        </div>
                    </div>
                </div>
                <Nota tono="alerta">
                    Los errores se cancelaron entre sí casi por completo. <b>Parte de esa compensación es estructural</b>
                    —existe sustitución real entre ahorro a la vista y depósitos a plazo, y cuando el socio traslada fondos
                    ambos rubros se mueven en sentido contrario— pero <b>parte es azar</b>.
                    <br />
                    <br />
                    No debe presentarse el error del agregado como medida de precisión del modelo ni esperarse que se repita.
                    La métrica defendible ante la Unidad de Riesgos es el <b>error por rubro y por banda</b>, no el del total.
                </Nota>
            </Panel> */}
        </div>
    );
};

export default Backtesting;
