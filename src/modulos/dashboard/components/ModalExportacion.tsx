import React, { useMemo, useState } from "react";
import { Button, Modal } from "antd";
import {
    CloseOutlined,
    DownloadOutlined,
    EyeOutlined,
    FileExcelOutlined,
    FilePdfOutlined,
    InfoCircleOutlined,
    PrinterOutlined,
} from "@ant-design/icons";
import { toast } from "react-toastify";
import { DashboardResponseDTO } from "../../../types/dashboard";
import { construirHojas, crearMetaInforme, descargarExcel, etiquetaHorizonte, HojaInforme, MetaInforme, textoCelda } from "../utils/informeExcel";
import { abrirInformePdf, PAGINAS_PDF } from "../utils/informePdf";

interface Props {
    abierto: boolean;
    onCerrar: () => void;
    datos: DashboardResponseDTO;
}

const letraColumna = (i: number) => String.fromCharCode(65 + i);

/** Vista previa del libro Excel: cuadrícula tipo hoja de cálculo con pestañas de hojas. */
const VistaPreviaExcel: React.FC<{
    abierto: boolean;
    onCerrar: () => void;
    hojas: HojaInforme[];
    meta: MetaInforme;
    periodo: string;
    onDescargar: () => void;
    descargando: boolean;
}> = ({ abierto, onCerrar, hojas, meta, periodo, onDescargar, descargando }) => {
    const [indice, setIndice] = useState(0);
    const hoja = hojas[indice];

    return (
        <Modal
            open={abierto}
            onCancel={onCerrar}
            footer={null}
            closable={false}
            width={1180}
            centered
            destroyOnHidden
            styles={{ content: { padding: 0, overflow: "hidden", borderRadius: 12 } }}
        >
            <div className="bg-green-700 text-white px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                        <FileExcelOutlined className="text-lg" />
                    </div>
                    <div className="min-w-0">
                        <div className="font-mono font-bold text-[12px] truncate">{meta.nombreBase}.xlsx</div>
                        <div className="text-[11px] text-green-100">{hojas.length} hojas con formato financiero y encabezados por hoja</div>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <Button
                        icon={<DownloadOutlined />}
                        loading={descargando}
                        onClick={onDescargar}
                        className="!bg-green-800 !border-green-600 !text-white hover:!bg-green-900"
                    >
                        Descargar .xlsx
                    </Button>
                    <button aria-label="Cerrar vista previa" onClick={onCerrar} className="w-8 h-8 rounded-md hover:bg-white/15 text-white">
                        <CloseOutlined />
                    </button>
                </div>
            </div>

            <div className="px-4 py-2 text-[11px] text-slate-500 border-b border-slate-200">
                Hoja: <b className="text-slate-700">{hoja.nombre}</b> · {hoja.sinDatos ? "sin datos" : `${hoja.filas.length} filas de datos`} · {periodo}
            </div>

            <div className="overflow-auto max-h-[60vh] bg-white">
                <table className="text-[12px] border-collapse min-w-full">
                    <thead className="sticky top-0 z-10">
                        <tr className="bg-slate-100 text-slate-500 text-[11px]">
                            <th className="w-12 border border-slate-200 font-normal">#</th>
                            {hoja.columnas.map((c, i) => (
                                <th key={c.titulo} className="border border-slate-200 font-normal py-1" style={{ minWidth: c.ancho * 7 }}>
                                    {letraColumna(i)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="bg-slate-50 text-center text-slate-400 border border-slate-200">1</td>
                            <td colSpan={hoja.columnas.length} className="bg-slate-900 text-white font-bold uppercase px-2 py-2 border border-slate-900">
                                {hoja.titulo}
                            </td>
                        </tr>
                        <tr>
                            <td className="bg-slate-50 text-center text-slate-400 border border-slate-200">2</td>
                            {hoja.columnas.map((c) => (
                                <td key={c.titulo} className="bg-blue-800 text-white font-bold uppercase text-[11px] px-2 py-1.5 border border-blue-900">
                                    {c.titulo}
                                </td>
                            ))}
                        </tr>
                        {hoja.filas.map((fila, r) => {
                            const esTotal = fila[0] === "TOTAL";
                            return (
                                <tr key={r} className={esTotal ? "bg-slate-100 font-bold" : "hover:bg-blue-50/40"}>
                                    <td className="bg-slate-50 text-center text-slate-400 border border-slate-200">{r + 3}</td>
                                    {fila.map((valor, c) => {
                                        const formato = hoja.columnas[c]?.formato;
                                        const numerico = typeof valor === "number";
                                        return (
                                            <td
                                                key={c}
                                                className={`px-2 py-1 border border-slate-200 whitespace-nowrap ${numerico ? "text-right tabular-nums" : ""} ${numerico && valor < 0 ? "text-rose-600" : "text-slate-700"}`}
                                            >
                                                {textoCelda(valor, formato)}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="flex gap-1 px-3 pt-2 pb-2 bg-slate-100 border-t border-slate-200 overflow-x-auto">
                {hojas.map((h, i) => (
                    <button
                        key={h.nombre}
                        onClick={() => setIndice(i)}
                        className={`px-3 py-1.5 rounded-md text-[12px] whitespace-nowrap border ${
                            i === indice
                                ? "bg-white text-green-700 border-green-600 font-semibold"
                                : "bg-slate-200/70 text-slate-600 border-transparent hover:bg-white"
                        }`}
                    >
                        {h.nombre}
                    </button>
                ))}
            </div>
        </Modal>
    );
};

const TarjetaFormato: React.FC<{
    icono: React.ReactNode;
    tonoIcono: string;
    titulo: string;
    contador: string;
    tonoContador: string;
    descripcion: string;
    archivo: string;
    acciones: React.ReactNode;
}> = ({ icono, tonoIcono, titulo, contador, tonoContador, descripcion, archivo, acciones }) => (
    <div className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4">
        <div className={`w-11 h-11 rounded-lg flex items-center justify-center text-xl shrink-0 ${tonoIcono}`}>{icono}</div>
        <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
                <b className="text-[15px] text-slate-800">{titulo}</b>
                <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded ${tonoContador}`}>{contador}</span>
            </div>
            <p className="text-[12px] text-slate-500 mt-1 mb-1.5 leading-relaxed">{descripcion}</p>
            <div className="font-mono text-[10.5px] text-slate-400 break-all">{archivo}</div>
        </div>
        <div className="flex sm:flex-col gap-2 shrink-0 sm:w-[160px]">{acciones}</div>
    </div>
);

/** «Centro de Exportación de Informes»: informe ejecutivo en PDF y libro de trabajo en Excel. */
const ModalExportacion: React.FC<Props> = ({ abierto, onCerrar, datos }) => {
    const [vistaPrevia, setVistaPrevia] = useState(false);
    const [descargando, setDescargando] = useState(false);

    // La referencia y la hora del nombre de archivo se fijan al abrir el modal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const meta = useMemo(() => crearMetaInforme(datos), [datos, abierto]);
    const hojas = useMemo(() => construirHojas(datos, meta), [datos, meta]);

    const handleDescargar = async () => {
        setDescargando(true);
        try {
            await descargarExcel(hojas, meta);
        } catch {
            toast.error("No se pudo generar el archivo Excel. Intente nuevamente.");
        } finally {
            setDescargando(false);
        }
    };

    const handleImprimir = () => {
        try {
            if (!abrirInformePdf(datos, meta)) {
                toast.warning("El navegador bloqueó la ventana del informe. Permita las ventanas emergentes para este sitio.");
            }
        } catch {
            toast.error("No se pudo generar el informe PDF. Intente nuevamente.");
        }
    };

    return (
        <>
            <Modal
                open={abierto && !vistaPrevia}
                onCancel={onCerrar}
                footer={null}
                closable={false}
                width={700}
                centered
                styles={{ content: { padding: 0, overflow: "hidden", borderRadius: 14 } }}
            >
                <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg bg-blue-600 flex items-center justify-center text-lg">
                            <DownloadOutlined />
                        </div>
                        <div>
                            <div className="text-[17px] font-bold">Centro de Exportación de Informes</div>
                            <div className="text-[12px] text-slate-300">Seleccione el formato oficial para el Comité de Liquidez</div>
                        </div>
                    </div>
                    <button aria-label="Cerrar" onClick={onCerrar} className="w-9 h-9 rounded-md hover:bg-white/10 text-white text-lg">
                        <CloseOutlined />
                    </button>
                </div>

                <div className="p-5 space-y-3">
                    <div className="flex gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5 text-[12px] text-blue-800">
                        <InfoCircleOutlined className="mt-0.5" />
                        <span>
                            Ambos formatos usan los filtros activos: <b>{datos.periodo.etiqueta}</b> y horizonte{" "}
                            <b>{etiquetaHorizonte(datos).toLowerCase()}</b>. Cifras en USD. Solo incluyen datos reales del sistema; las
                            secciones sin información figuran como «Sin datos».
                        </span>
                    </div>

                    <TarjetaFormato
                        icono={<FilePdfOutlined />}
                        tonoIcono="bg-rose-50 text-rose-600"
                        titulo="Informe Ejecutivo en PDF"
                        contador={`${PAGINAS_PDF} páginas`}
                        tonoContador="bg-rose-50 text-rose-600"
                        descripcion="Portada con ficha técnica e indicadores clave, alertas, saldo y flujo neto proyectado, rubros con su intervalo del 80%, backtesting del modelo, bóvedas y feriados."
                        archivo={`${meta.nombreBase}.pdf`}
                        acciones={
                            <Button type="primary" danger icon={<PrinterOutlined />} onClick={handleImprimir} className="w-full font-semibold">
                                Ver e imprimir
                            </Button>
                        }
                    />

                    <TarjetaFormato
                        icono={<FileExcelOutlined />}
                        tonoIcono="bg-green-50 text-green-700"
                        titulo="Libro de Trabajo Excel (.xlsx)"
                        contador={`${hojas.length} hojas`}
                        tonoContador="bg-green-50 text-green-700"
                        descripcion="Parámetros, KPIs, alertas, saldo proyectado por mes, rubros, backtesting, agencias, bóvedas, bóvedas transportadoras y feriados."
                        archivo={`${meta.nombreBase}.xlsx`}
                        acciones={
                            <>
                                <Button
                                    type="primary"
                                    icon={<DownloadOutlined />}
                                    loading={descargando}
                                    onClick={handleDescargar}
                                    className="w-full font-semibold !bg-green-700 hover:!bg-green-600"
                                >
                                    Descargar .xlsx
                                </Button>
                                <Button icon={<EyeOutlined />} onClick={() => setVistaPrevia(true)} className="w-full">
                                    Previsualizar
                                </Button>
                            </>
                        }
                    />
                </div>

                <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-[12px] text-slate-500">
                    <span>
                        Período: <b className="text-slate-700">{datos.periodo.etiqueta}</b> · Corte contable{" "}
                        {datos.proyeccion.datos?.proyeccion.corte ?? "sin datos"} · {etiquetaHorizonte(datos)}
                    </span>
                    <Button type="text" onClick={onCerrar} className="font-semibold">
                        Cancelar
                    </Button>
                </div>
            </Modal>

            <VistaPreviaExcel
                abierto={abierto && vistaPrevia}
                onCerrar={() => setVistaPrevia(false)}
                hojas={hojas}
                meta={meta}
                periodo={`${datos.periodo.etiqueta} · ${etiquetaHorizonte(datos)}`}
                onDescargar={handleDescargar}
                descargando={descargando}
            />
        </>
    );
};

export default ModalExportacion;
