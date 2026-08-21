import React, { useMemo } from "react";
import { Table } from "antd";
import type { ColumnType } from "antd/es/table";
import { BarChartOutlined, LineChartOutlined, TableOutlined, WarningOutlined } from "@ant-design/icons";
import {
    Horizonte,
    ProyeccionResponseDTO,
    RubroProyeccionDTO,
    SendaAgregadaVM,
} from "../../../../types/flujoCajaOperativoEstadistico";
import { COLORES, conf, fmt, intervalo, ordenarConOtrosAlFinal, sgn } from "../../flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import { PuntoDeQuiebre, usePuntosDeQuiebre } from "../../flujoCajaOperativoEstadistico/utils/usePuntosDeQuiebre";
import { Nota, Panel, TagConfianza, TagModelo } from "./Panel";
import SparklineRubro from "./SparklineRubro";
import BarrasRubrosChart from "./BarrasRubrosChart";
import SendaProyectadaChart from "./SendaProyectadaChart";

interface Props {
    proyeccion: ProyeccionResponseDTO;
    senda: SendaAgregadaVM;
    horizonte: Horizonte;
    totales: {
        entradas: RubroProyeccionDTO[];
        salidas: RubroProyeccionDTO[];
        totalEntradas: number;
        totalSalidas: number;
        neto: number;
        sigmaEntradas: number;
        sigmaSalidas: number;
        sigmaNeto: number;
    };
}

type TipoFila = "seccion" | "dato" | "subtotal" | "neto";

interface FilaTabla {
    key: string;
    tipo: TipoFila;
    etiqueta: string;
    rubro?: RubroProyeccionDTO;
    proyeccion?: number;
    /** Semiancho del intervalo, usado en las filas de subtotal y neto. */
    sigma?: number;
}

const FlujoProyectado: React.FC<Props> = ({ proyeccion, senda, horizonte, totales }) => {
    const { entradas, salidas, totalEntradas, totalSalidas, neto, sigmaEntradas, sigmaSalidas, sigmaNeto } = totales;
    const etiquetaHorizonte = proyeccion.etiquetas[horizonte];
    const screens = usePuntosDeQuiebre();

    const filas = useMemo<FilaTabla[]>(() => {
        const rows: FilaTabla[] = [];

        rows.push({ key: "sec-e", tipo: "seccion", etiqueta: "ENTRADAS DE EFECTIVO" });
        ordenarConOtrosAlFinal(entradas, horizonte).forEach((r) =>
            rows.push({ key: `e-${r.rubro}`, tipo: "dato", etiqueta: r.rubro, rubro: r })
        );
        rows.push({
            key: "sub-e",
            tipo: "subtotal",
            etiqueta: "TOTAL ENTRADAS",
            proyeccion: totalEntradas,
            sigma: sigmaEntradas,
        });

        rows.push({ key: "sec-s", tipo: "seccion", etiqueta: "SALIDAS DE EFECTIVO " });
        ordenarConOtrosAlFinal(salidas, horizonte).forEach((r) =>
            rows.push({ key: `s-${r.rubro}`, tipo: "dato", etiqueta: r.rubro, rubro: r })
        );
        rows.push({
            key: "sub-s",
            tipo: "subtotal",
            etiqueta: "TOTAL SALIDAS",
            proyeccion: totalSalidas,
            sigma: sigmaSalidas,
        });

        rows.push({
            key: "neto",
            tipo: "neto",
            etiqueta: "FLUJO NETO DEL PERÍODO",
            proyeccion: neto,
            sigma: sigmaNeto,
        });

        return rows;
    }, [entradas, salidas, horizonte, totalEntradas, totalSalidas, neto, sigmaEntradas, sigmaSalidas, sigmaNeto]);

    // Solo el teléfono (< md) reduce a Concepto · Proyección · Confianza, que
    // es lo mínimo legible sin obligar a desplazarse en horizontal. Desde md
    // (tablet/laptop en adelante) se muestran las 8 columnas del diseño de
    // referencia, con scroll horizontal si hiciera falta.
    const especificaciones: { desde?: PuntoDeQuiebre; col: ColumnType<FilaTabla> }[] = [
        {
            col: {
                title: "Concepto",
                dataIndex: "etiqueta",
                key: "etiqueta",
                width: screens.md ? 210 : 118,
                render: (texto: string, fila) => {
                    if (fila.tipo === "seccion") {
                        return <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{texto}</span>;
                    }
                    if (fila.tipo === "neto") {
                        return <span className="text-[10px] font-bold text-white">{texto}</span>;
                    }
                    if (fila.tipo === "subtotal") {
                        return <span className="text-[10px] font-bold text-slate-800">{texto}</span>;
                    }
                    return (
                        <div className="leading-tight">
                            <div className="text-[10px] font-medium text-slate-700">{texto}</div>
                            <div className="text-[8.5px] font-mono text-slate-400">{fila.rubro?.cuentas}</div>
                        </div>
                    );
                },
            },
        },
        {
            desde: "md",
            col: {
                title: "Histórico",
                key: "historico",
                width: 116,
                render: (_, fila) =>
                    fila.rubro ? (
                        <SparklineRubro
                            historico={fila.rubro.historico}
                            proyeccion={intervalo(fila.rubro, horizonte).proyeccion}
                        />
                    ) : null,
            },
        },
        {
            desde: "md",
            col: {
                title: "Último real",
                key: "ultimoReal",
                align: "right",
                render: (_, fila) =>
                    fila.rubro ? <span className="text-[10px] font-mono text-slate-600">{fmt(fila.rubro.ultimoReal)}</span> : null,
            },
        },
        {
            col: {
                title: "Proyección",
                key: "proyeccion",
                align: "right",
                render: (_, fila) => {
                    const valor = fila.rubro ? intervalo(fila.rubro, horizonte).proyeccion : fila.proyeccion ?? 0;
                    if (fila.tipo === "neto") {
                        return (
                            <span className={`text-[11px] font-mono font-bold ${neto >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                                {sgn(valor)}
                            </span>
                        );
                    }
                    const peso = fila.tipo === "subtotal" ? "font-bold" : "font-semibold";
                    return <span className={`text-[10px] font-mono ${peso} text-slate-800`}>{fmt(valor)}</span>;
                },
            },
        },
        {
            desde: "md",
            col: {
                title: "Intervalo 80%",
                key: "intervalo",
                align: "right",
                render: (_, fila) => {
                    if (fila.rubro) {
                        const v = intervalo(fila.rubro, horizonte);
                        return (
                            <span className="text-[9.5px] font-mono text-slate-400">
                                {fmt(v.lo80)} … {fmt(v.hi80)}
                            </span>
                        );
                    }
                    if (fila.sigma === undefined) return null;
                    const color = fila.tipo === "neto" ? "text-slate-300" : "text-slate-400";
                    return <span className={`text-[9.5px] font-mono ${color}`}>±{fmt(fila.sigma)}</span>;
                },
            },
        },
        {
            desde: "md",
            col: {
                title: "Modelo",
                key: "modelo",
                align: "center",
                render: (_, fila) => (fila.rubro ? <TagModelo modelo={fila.rubro.modelo} /> : null),
            },
        },
        {
            desde: "md",
            col: {
                title: "MASE",
                key: "mase",
                align: "right",
                render: (_, fila) => {
                    if (!fila.rubro) return null;
                    const m = fila.rubro.mase;
                    if (m === null) return <span className="text-[10px] font-mono text-slate-400">—</span>;
                    const color = m < 0.7 ? "text-emerald-600" : m < 1 ? "text-slate-700" : "text-red-500";
                    return <span className={`text-[10px] font-mono font-semibold ${color}`}>{m.toFixed(2)}</span>;
                },
            },
        },
        {
            col: {
                title: "Confianza",
                key: "confianza",
                align: "center",
                render: (_, fila) => (fila.rubro ? <TagConfianza confianza={conf(fila.rubro)} /> : null),
            },
        },
    ];

    // Solo las columnas que caben en el ancho actual; la primera absorbe el
    // colSpan de las filas de sección, por eso depende del total visible.
    const columnas: ColumnType<FilaTabla>[] = especificaciones
        .filter((e) => !e.desde || screens[e.desde])
        .map((e, i, visibles) => ({
            ...e.col,
            onCell: (fila: FilaTabla) => ({
                colSpan: fila.tipo === "seccion" ? (i === 0 ? visibles.length : 0) : 1,
            }),
        }));

    return (
        <div className="space-y-2">
            {/* La barra lateral (principales entradas/salidas y rubros no
                calculables) va junto a la tabla desde "lg"; en pantallas más
                angostas no cabrían ambas cosas cómodamente y se apila debajo. */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-2">
                {/* Estado de flujo proyectado */}
                <Panel
                    titulo={`Estado de flujo de caja proyectado — ${etiquetaHorizonte}`}
                    subtitulo="Cifras en USD · intervalo de predicción al 80%"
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
                        // En móvil la tabla se ciñe al contenedor y el texto fluye;
                        // desde md vuelve a max-content para no comprimir columnas.
                        scroll={screens.md ? { x: "max-content" } : undefined}
                        locale={{ emptyText: "No hay rubros proyectados" }}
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

                {/* Columna lateral */}
                <div className="space-y-2">
                    <Panel titulo="Principales entradas" icono={<BarChartOutlined />} tono="bg-emerald-50 text-emerald-600">
                        <BarrasRubrosChart rubros={entradas} horizonte={horizonte} color={COLORES.entrada} />
                    </Panel>

                    <Panel titulo="Principales salidas" icono={<BarChartOutlined />} tono="bg-red-50 text-red-500">
                        <BarrasRubrosChart rubros={salidas} horizonte={horizonte} color={COLORES.salida} />
                    </Panel>

                    <Panel
                        titulo="Rubros no calculables"
                        subtitulo="Requieren datos que esta base no contiene"
                        icono={<WarningOutlined />}
                        tono="bg-amber-50 text-amber-600"
                    >
                        <div className="space-y-2.5">
                            {proyeccion.rubrosNoCalculables.map((f) => (
                                <div key={f.rubro}>
                                    <div className="text-[10px] font-medium text-slate-700">{f.rubro}</div>
                                    <div className="text-[9px] text-slate-400 leading-relaxed mt-0.5">{f.motivo}</div>
                                </div>
                            ))}
                            {!proyeccion.rubrosNoCalculables.length && (
                                <div className="text-[9.5px] text-slate-400">Todos los rubros son calculables.</div>
                            )}
                        </div>
                    </Panel>
                </div>
            </div>

            {/* Senda proyectada */}
            <Panel
                titulo="Senda proyectada del flujo neto"
                subtitulo="12 meses desde el corte · banda sombreada: intervalo al 80%"
                icono={<LineChartOutlined />}
            >
                <SendaProyectadaChart data={senda} />
                <Nota>
                    El intervalo se ensancha con el horizonte porque la incertidumbre se acumula. La banda del agregado{" "}
                    <b>no es la suma de las bandas individuales</b>: se compone en varianza suponiendo errores independientes
                    entre rubros. Si los rubros están correlacionados —y captaciones y colocaciones suelen estarlo— el
                    intervalo real es más ancho.
                </Nota>
            </Panel>
        </div>
    );
};

export default FlujoProyectado;
