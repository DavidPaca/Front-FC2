import React, { useEffect, useMemo, useState } from "react";
import { Alert, Spin, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { DatabaseOutlined } from "@ant-design/icons";
import {
    getCargas,
    getEstructurasDetalle,
    getSaludMotor,
    mensajeErrorCarga,
} from "../../services/cargaDatosService";
import {
    CargaBitacoraDTO,
    CuadreLineaDTO,
    EstructuraCorteDTO,
    EstructurasDetalleDTO,
    MotorSaludDTO,
} from "../../types/cargaDatos";
import EncabezadoCarga from "./components/EncabezadoCarga";
import { fFecha, fFechaHora, num } from "./utils/carga";

const CONTROLES: [string, string][] = [
    ["Estructura reconocida", "El XML debe ser de la estructura de la pantalla: B11, B13, D01, C01, C02 o S01."],
    ["Entidad correcta", "El RUC del archivo debe ser el de la cooperativa activa de la base."],
    ["Un corte por archivo", "La fecha de corte debe venir en formato dd/MM/yyyy y no repetirse entre los archivos de la misma subida."],
    ["Archivo legible", "El XML tiene que estar bien formado y traer las cuentas, operaciones o socios."],
    ["Sin cuentas repetidas", "En B11 y B13 cada código de cuenta aparece una sola vez en el archivo."],
];

const NOMBRE_CUENTA: Record<string, string> = {
    "2101": "vista",
    "2102": "reporto",
    "2103": "plazo",
    "2104": "garantía",
    "2105": "restringidos",
    "14 − 1499": "cartera",
    "31": "aportes",
};

const Tarjeta: React.FC<{ titulo: string; valor: React.ReactNode; detalle: string }> = ({ titulo, valor, detalle }) => (
    <div className="bg-white rounded-2xl p-4 shadow-md border border-gray-100">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{titulo}</div>
        <div className="mt-1 text-lg font-black text-slate-800 leading-tight">{valor}</div>
        <div className="mt-1 text-[11px] text-slate-400">{detalle}</div>
    </div>
);

const textoCuadre = (cuadre: CuadreLineaDTO[]) => {
    if (cuadre.length === 0) return <span className="text-slate-400">—</span>;
    const mal = cuadre.filter((x) => x.cuadra === false);
    if (mal.length > 0)
        return (
            <Tag color="error">
                No cuadra: {mal.map((x) => `${NOMBRE_CUENTA[x.cuenta] || x.cuenta} ${num(Math.round(x.diferencia ?? 0))}`).join(", ")}
            </Tag>
        );
    if (cuadre.every((x) => x.cuadra == null)) return <span className="text-slate-400">Sin B11 del mes</span>;
    return (
        <Tag color="success">
            Cuadra: {cuadre.filter((x) => x.cuadra).map((x) => NOMBRE_CUENTA[x.cuenta] || x.cuenta).join(", ")}
        </Tag>
    );
};

const CargarDatos: React.FC = () => {
    const [salud, setSalud] = useState<MotorSaludDTO | null>(null);
    const [detalle, setDetalle] = useState<EstructurasDetalleDTO | null>(null);
    const [cargas, setCargas] = useState<CargaBitacoraDTO[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [avisoMotor, setAvisoMotor] = useState<string | null>(null);

    useEffect(() => {
        let vigente = true;
        setCargando(true);
        setError(null);
        Promise.all([
            getEstructurasDetalle(),
            getCargas(),
            getSaludMotor().catch((e) => {
                if (vigente) setAvisoMotor(mensajeErrorCarga(e));
                return null;
            }),
        ])
            .then(([est, bitacora, motor]) => {
                if (!vigente) return;
                setDetalle(est);
                setCargas([...(bitacora || [])].sort((a, b) => (a.cargadoEn < b.cargadoEn ? 1 : -1)));
                setSalud(motor);
            })
            .catch((e) => vigente && setError(mensajeErrorCarga(e)))
            .finally(() => vigente && setCargando(false));
        return () => {
            vigente = false;
        };
    }, []);

    const diarias = cargas.filter((c) => c.periodicidad === "D").length;
    const mensuales = cargas.length - diarias;
    const ultimoB11 = detalle?.b11Hasta || salud?.ultimoCorte || null;
    const proximo = salud?.primerProyectable || null;

    const columnasDetalle: ColumnsType<EstructuraCorteDTO> = useMemo(
        () => [
            { title: "Fecha de corte", dataIndex: "fechaCorte", render: (v: string) => fFecha(v) },
            { title: "D01", dataIndex: "d01", align: "right", render: (v: number | null) => (v == null ? "—" : num(v)) },
            { title: "C01", dataIndex: "c01", align: "right", render: (v: number | null) => (v == null ? "—" : num(v)) },
            { title: "C02", dataIndex: "c02", align: "right", render: (v: number | null) => (v == null ? "—" : num(v)) },
            { title: "S01", dataIndex: "s01", align: "right", render: (v: number | null) => (v == null ? "—" : num(v)) },
            { title: "Cuadre con el B11", dataIndex: "cuadre", render: (v: CuadreLineaDTO[]) => textoCuadre(v || []) },
        ],
        []
    );

    const columnasBitacora: ColumnsType<CargaBitacoraDTO> = useMemo(
        () => [
            { title: "Fecha de corte", dataIndex: "fechaCorte", render: (v: string) => fFecha(v) },
            {
                title: "Estructura",
                render: (_, r) => `${r.estructura || "—"} · ${r.periodicidad === "D" ? "diario" : "mensual"}`,
            },
            { title: "Fuente", dataIndex: "fuente" },
            { title: "Archivo", dataIndex: "archivo", ellipsis: true, render: (v: string | null) => v || "—" },
            { title: "Registros", dataIndex: "filas", align: "right", render: (v: number) => (v ? num(v) : "—") },
            { title: "Cargado", dataIndex: "cargadoEn", render: (v: string) => fFechaHora(v) },
            { title: "Usuario", dataIndex: "usuario", render: (v: string | null) => v || "—" },
            {
                title: "Observación",
                render: (_, r) =>
                    [r.simulado && "Simulado", r.reemplazo && "Reemplazó el corte"].filter(Boolean).join(" · ") || "—",
            },
        ],
        []
    );

    return (
        <div className="space-y-2 p-1">
            <EncabezadoCarga
                icono={<DatabaseOutlined />}
                titulo="Carga de Datos"
                descripcion="Estado de los balances B11 y B13 y de las estructuras D01, C01, C02 y S01"
            />

            {error && <Alert type="error" showIcon message="No se pudo consultar la carga de datos" description={error} />}
            {avisoMotor && (
                <Alert type="warning" showIcon message="El motor no respondió" description={avisoMotor} />
            )}

            <Spin spinning={cargando}>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
                    <Tarjeta
                        titulo="Estado del motor"
                        valor={
                            salud ? (
                                <Tag color={salud.estado === "operativo" && salud.baseConectada ? "success" : "error"}>
                                    {salud.estado === "operativo" && salud.baseConectada ? "Operativo" : "Degradado"}
                                </Tag>
                            ) : (
                                "—"
                            )
                        }
                        detalle={salud ? `Versión ${salud.motorVersion}` : "Sin respuesta del motor"}
                    />
                    <Tarjeta
                        titulo="Cierres mensuales"
                        valor={num(detalle?.cortesB11 ?? 0)}
                        detalle={
                            detalle?.b11Desde
                                ? `${fFecha(detalle.b11Desde)} a ${fFecha(detalle.b11Hasta)}`
                                : "Ninguno"
                        }
                    />
                    <Tarjeta
                        titulo="Próximo mes proyectable"
                        valor={proximo ? fFecha(proximo) : "—"}
                        detalle={ultimoB11 ? `Requiere el cierre del ${fFecha(ultimoB11)}` : "Requiere el cierre anterior"}
                    />
                    <Tarjeta
                        titulo="Cargas recientes"
                        valor={num(cargas.length)}
                        detalle={
                            cargas.length
                                ? `${num(diarias)} diarias y ${num(mensuales)} mensuales; última del ${fFecha(cargas[0].fechaCorte)}${
                                      cargas.some((c) => c.simulado) ? ", con simuladas" : ""
                                  }`
                                : "Ninguna"
                        }
                    />
                </div>

                <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
                    <div className="bg-white rounded-2xl p-4 shadow-md border border-gray-100">
                        <h2 className="text-sm font-bold text-slate-800 m-0">Cómo se cargan los archivos</h2>
                        <p className="mt-2 mb-0 text-xs leading-5 text-slate-600">
                            Los balances B11 y B13 se suben en <b>Cargar Balances</b>. Las estructuras D01, C01, C02 y S01
                            se suben en <b>Cargar Estructuras</b>. Se aceptan XML de la SEPS o un ZIP, un corte por archivo.
                            Se pueden enviar varios a la vez. Si el corte ya existe, la carga lo reemplaza.
                        </p>
                    </div>
                    <div className="bg-white rounded-2xl p-4 shadow-md border border-gray-100">
                        <h2 className="text-sm font-bold text-slate-800 m-0">Controles antes de escribir</h2>
                        <dl className="mt-2 mb-0 grid grid-cols-1 gap-x-3 gap-y-1.5 text-xs">
                            {CONTROLES.map(([titulo, texto]) => (
                                <div key={titulo}>
                                    <dt className="font-semibold text-slate-700">{titulo}</dt>
                                    <dd className="m-0 text-slate-500">{texto}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="mt-2 mb-0 text-[11px] text-slate-400">
                            Si un control falla, el archivo no se carga. Cada carga queda en la bitácora con el archivo, su
                            huella, el usuario y la hora.
                        </p>
                    </div>
                </div>

                <div className="mt-2 bg-white rounded-2xl p-4 shadow-md border border-gray-100">
                    <h2 className="text-sm font-bold text-slate-800 m-0">Estructuras de detalle</h2>
                    <p className="mt-1 mb-3 text-[11px] text-slate-400">
                        D01, C01, C02 y S01 por corte, con su cuadre contra el B11 del mismo mes. La posición diaria usa el
                        D01 para los vencimientos de depósitos a plazo y el C02, con el C01, para las cuotas de capital por
                        cobrar. El cuadre se informa y no bloquea la carga: el B11 del mes puede llegar después.
                    </p>
                    <Table
                        size="small"
                        rowKey="fechaCorte"
                        pagination={{ pageSize: 8, showSizeChanger: false }}
                        columns={columnasDetalle}
                        dataSource={[...(detalle?.cortes || [])].reverse()}
                        locale={{ emptyText: "No hay estructuras de detalle cargadas." }}
                        scroll={{ x: 720 }}
                    />
                </div>

                <div className="mt-2 bg-white rounded-2xl p-4 shadow-md border border-gray-100">
                    <h2 className="text-sm font-bold text-slate-800 m-0">Bitácora de cargas</h2>
                    <p className="mt-1 mb-3 text-[11px] text-slate-400">
                        {cargas.length
                            ? `La más reciente primero · ${num(mensuales)} mensuales y ${num(diarias)} diarias`
                            : "Todavía no hay cargas registradas."}
                    </p>
                    <Table
                        size="small"
                        rowKey="cargaID"
                        pagination={{ pageSize: 10, showSizeChanger: false }}
                        columns={columnasBitacora}
                        dataSource={cargas}
                        scroll={{ x: 960, y: 420 }}
                    />
                </div>
            </Spin>
        </div>
    );
};

export default CargarDatos;
