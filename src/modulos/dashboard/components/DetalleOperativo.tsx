import React, { useMemo, useState } from "react";
import { Input, Tabs } from "antd";
import {
    BankOutlined,
    CalendarOutlined,
    CarOutlined,
    FlagOutlined,
    SafetyCertificateOutlined,
    SearchOutlined,
    ShopOutlined,
    UnorderedListOutlined,
} from "@ant-design/icons";
import { Panel, TagConfianza, TagModelo } from "../../reportes/components/flujoCajaOperativoEstadistico/Panel";
import { conf, intervalo } from "../../reportes/flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import { DashboardResponseDTO } from "../../../types/dashboard";
import { fechaDMA, fmtUSD } from "../utils/formato";
import SinDatos from "./SinDatos";

const TH = "text-left px-3 py-2 font-semibold";
const THN = "text-right px-3 py-2 font-semibold";
const TD = "px-3 py-1.5";
const TDN = "px-3 py-1.5 text-right tabular-nums";

const Tabla: React.FC<{ minimo?: number; children: React.ReactNode }> = ({ minimo = 640, children }) => (
    <div className="overflow-x-auto">
        <table className="w-full text-[11px]" style={{ minWidth: minimo }}>
            {children}
        </table>
    </div>
);

const Encabezado: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase">
        <tr>{children}</tr>
    </thead>
);

const Rubros: React.FC<{ datos: DashboardResponseDTO }> = ({ datos }) => {
    const p = datos.proyeccion.datos;
    if (!p) return <SinDatos motivo={datos.proyeccion.motivo} />;
    const h = datos.horizonte;
    const rubros = [...p.proyeccion.rubros].sort((a, b) => (a.tipo === b.tipo ? intervalo(b, h).proyeccion - intervalo(a, h).proyeccion : a.tipo === "E" ? -1 : 1));

    return (
        <div className="space-y-3">
            <Panel
                titulo="Rubros proyectados"
                subtitulo={`Proyección ${p.proyeccion.etiquetas[h]} con intervalo de confianza del 80%`}
                icono={<UnorderedListOutlined />}
                sinPadding
                extra={`${rubros.length} rubros`}
            >
                <Tabla minimo={820}>
                    <Encabezado>
                        <th className={TH}>Rubro</th>
                        <th className={TH}>Tipo</th>
                        <th className={TH}>Modelo</th>
                        <th className={TH}>Confianza</th>
                        <th className={THN}>Último real</th>
                        <th className={THN}>Proyección</th>
                        <th className={THN}>Intervalo 80%</th>
                    </Encabezado>
                    <tbody className="divide-y divide-slate-100">
                        {rubros.map((r) => {
                            const v = intervalo(r, h);
                            return (
                                <tr key={r.rubro}>
                                    <td className={`${TD} font-medium text-slate-700`}>{r.rubro}</td>
                                    <td className={TD}>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] ${r.tipo === "E" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>
                                            {r.tipo === "E" ? "Entrada" : "Salida"}
                                        </span>
                                    </td>
                                    <td className={TD}><TagModelo modelo={r.modelo} /></td>
                                    <td className={TD}><TagConfianza confianza={conf(r)} /></td>
                                    <td className={`${TDN} text-slate-500`}>{fmtUSD(r.ultimoReal)}</td>
                                    <td className={`${TDN} font-semibold text-slate-800`}>{fmtUSD(v.proyeccion)}</td>
                                    <td className={`${TDN} text-slate-500`}>
                                        {fmtUSD(v.lo80)} – {fmtUSD(v.hi80)}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </Tabla>
            </Panel>

            {p.proyeccion.rubrosNoCalculables.length > 0 && (
                <Panel titulo="Rubros que no se pueden proyectar" subtitulo="La base de datos no permite estimarlos" icono={<UnorderedListOutlined />} tono="bg-amber-50 text-amber-600">
                    <ul className="text-[11px] text-slate-600 space-y-1 m-0 pl-4 list-disc">
                        {p.proyeccion.rubrosNoCalculables.map((r) => (
                            <li key={r.rubro}>
                                <b>{r.rubro}</b> — {r.motivo}
                            </li>
                        ))}
                    </ul>
                </Panel>
            )}
        </div>
    );
};

const Agencias: React.FC<{ datos: DashboardResponseDTO }> = ({ datos }) => {
    const [filtro, setFiltro] = useState("");
    const agencias = useMemo(
        () => (datos.agencias.datos ?? []).filter((a) => a.nombre.toLowerCase().includes(filtro.trim().toLowerCase())),
        [datos.agencias.datos, filtro]
    );

    if (!datos.agencias.datos) return <SinDatos motivo={datos.agencias.motivo} />;

    return (
        <Panel
            titulo="Agencias registradas"
            subtitulo="Catálogo de Mantenimiento › Gestión de agencias"
            icono={<ShopOutlined />}
            sinPadding
            extra={
                <Input
                    size="small"
                    allowClear
                    prefix={<SearchOutlined className="text-slate-400" />}
                    placeholder="Filtrar agencia..."
                    className="w-[170px]"
                    value={filtro}
                    onChange={(e) => setFiltro(e.target.value)}
                />
            }
        >
            <Tabla minimo={760}>
                <Encabezado>
                    <th className={TH}>Agencia</th>
                    <th className={TH}>Código SEPS</th>
                    <th className={TH}>Provincia / cantón</th>
                    <th className={TH}>Dirección</th>
                    <th className={TH}>Responsable</th>
                    <th className={THN}>Bóvedas</th>
                </Encabezado>
                <tbody className="divide-y divide-slate-100">
                    {agencias.map((a) => (
                        <tr key={a.agenciaID}>
                            <td className={`${TD} font-medium text-slate-700`}>{a.nombre}</td>
                            <td className={TD}>{a.codigoSEPS}</td>
                            <td className={TD}>
                                {a.provinciaNombre} / {a.cantonNombre}
                            </td>
                            <td className={`${TD} text-slate-500`}>{a.direccion}</td>
                            <td className={TD}>{a.responsable}</td>
                            <td className={TDN}>{a.numeroBovedas}</td>
                        </tr>
                    ))}
                    {agencias.length === 0 && (
                        <tr>
                            <td colSpan={6} className="text-center text-slate-400 py-4">
                                Ninguna agencia coincide con «{filtro}».
                            </td>
                        </tr>
                    )}
                </tbody>
            </Tabla>
        </Panel>
    );
};

const cupo = (v: number) => (v ? fmtUSD(v) : <span className="text-slate-300">Sin configurar</span>);

const Bovedas: React.FC<{ datos: DashboardResponseDTO }> = ({ datos }) => (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <Panel titulo="Bóvedas" subtitulo="Cupos de efectivo configurados por bóveda" icono={<BankOutlined />} sinPadding>
            {datos.bovedas.datos ? (
                <Tabla minimo={560}>
                    <Encabezado>
                        <th className={TH}>Código</th>
                        <th className={TH}>Agencia</th>
                        <th className={TH}>Responsable</th>
                        <th className={THN}>Límite inf.</th>
                        <th className={THN}>Saldo óptimo</th>
                        <th className={THN}>Límite sup.</th>
                    </Encabezado>
                    <tbody className="divide-y divide-slate-100">
                        {datos.bovedas.datos.map((b) => (
                            <tr key={b.bovedaID}>
                                <td className={`${TD} font-medium`}>{b.codigo}</td>
                                <td className={TD}>{b.agenciaNombre}</td>
                                <td className={TD}>{b.responsableNombre}</td>
                                <td className={TDN}>{cupo(b.limiteInferior)}</td>
                                <td className={TDN}>{cupo(b.saldoOptimo)}</td>
                                <td className={TDN}>{cupo(b.limiteSuperior)}</td>
                            </tr>
                        ))}
                    </tbody>
                </Tabla>
            ) : (
                <div className="p-3">
                    <SinDatos motivo={datos.bovedas.motivo} />
                </div>
            )}
        </Panel>

        <Panel titulo="Bóvedas transportadoras" subtitulo="Cupos y frecuencia de traslado" icono={<CarOutlined />} sinPadding>
            {datos.bovedasTransportadora.datos ? (
                <Tabla minimo={560}>
                    <Encabezado>
                        <th className={TH}>Código</th>
                        <th className={TH}>Agencia</th>
                        <th className={TH}>Transportadora</th>
                        <th className={TH}>Frecuencia</th>
                        <th className={THN}>Cupo inf.</th>
                        <th className={THN}>Cupo sup.</th>
                    </Encabezado>
                    <tbody className="divide-y divide-slate-100">
                        {datos.bovedasTransportadora.datos.map((b) => (
                            <tr key={b.bovedaTransportadoraID}>
                                <td className={`${TD} font-medium`}>{b.codigo}</td>
                                <td className={TD}>{b.agenciaNombre}</td>
                                <td className={TD}>{b.transportadoraNombre || "—"}</td>
                                <td className={TD}>{b.frecuenciaTrasladoNombre || "—"}</td>
                                <td className={TDN}>{cupo(b.cupoInferior)}</td>
                                <td className={TDN}>{cupo(b.cupoSuperior)}</td>
                            </tr>
                        ))}
                    </tbody>
                </Tabla>
            ) : (
                <div className="p-3">
                    <SinDatos motivo={datos.bovedasTransportadora.motivo} />
                </div>
            )}
        </Panel>
    </div>
);

const Calendario: React.FC<{ datos: DashboardResponseDTO }> = ({ datos }) => {
    if (!datos.feriados.datos) return <SinDatos motivo={datos.feriados.motivo} />;
    const hoy = new Date().toISOString().slice(0, 10);
    const feriados = [...datos.feriados.datos].sort((a, b) => a.fecha.localeCompare(b.fecha));

    return (
        <Panel titulo="Feriados registrados" subtitulo="Días sin atención que afectan la planificación de liquidez" icono={<CalendarOutlined />} sinPadding>
            <div className="divide-y divide-slate-100">
                {feriados.map((f) => {
                    const pasado = f.fecha.slice(0, 10) < hoy;
                    return (
                        <div key={f.fechaID} className={`flex flex-wrap items-center gap-3 px-3 py-2 text-[11px] ${pasado ? "opacity-60" : ""}`}>
                            <div className="w-7 h-7 rounded-md flex items-center justify-center bg-violet-50 text-violet-600">
                                <FlagOutlined />
                            </div>
                            <div className="w-[80px] tabular-nums text-slate-600 font-medium">{fechaDMA(f.fecha)}</div>
                            <span className={`px-2 py-0.5 rounded text-[10px] ${f.esNacional ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-600"}`}>
                                {f.esNacional ? "Nacional" : "Local"}
                            </span>
                            <div className="flex-1 min-w-[200px] text-slate-700">{f.descripcion}</div>
                            <div className="text-slate-400">
                                {f.agencias?.length ? f.agencias.map((a) => a.nombre).join(", ") : "Todas las agencias"}
                            </div>
                            {pasado && <span className="text-[10px] text-slate-400">Pasado</span>}
                        </div>
                    );
                })}
            </div>
        </Panel>
    );
};

const etiqueta = (icono: React.ReactNode, texto: string) => (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
        {icono}
        {texto}
    </span>
);

/** Sección inferior: detalle por rubro, agencia, bóveda y calendario. */
const DetalleOperativo: React.FC<{ datos: DashboardResponseDTO }> = ({ datos }) => (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-3 pb-3 min-w-0">
        <Tabs
            size="small"
            items={[
                { key: "rubros", label: etiqueta(<UnorderedListOutlined />, "Rubros proyectados"), children: <Rubros datos={datos} /> },
                { key: "agencias", label: etiqueta(<ShopOutlined />, "Agencias"), children: <Agencias datos={datos} /> },
                { key: "bovedas", label: etiqueta(<BankOutlined />, "Bóvedas y transportadora"), children: <Bovedas datos={datos} /> },
                { key: "calendario", label: etiqueta(<CalendarOutlined />, "Feriados"), children: <Calendario datos={datos} /> },
                {
                    key: "riesgo",
                    label: etiqueta(<SafetyCertificateOutlined />, "Cupos y riesgo de liquidez"),
                    children: (
                        <SinDatos motivo="El servicio de Gestión de Riesgo todavía no devuelve saldos por agencia, cupos Miller-Orr, VaR ni pruebas de estrés." />
                    ),
                },
            ]}
        />
    </div>
);

export default DetalleOperativo;
