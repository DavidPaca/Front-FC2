import React, { useEffect, useState, useRef } from "react";
import useService from "../../hooks/useService";
import { toast, ToastContainer } from "react-toastify";
import Swal from "sweetalert2";
import { ColumnType } from "antd/es/table";

import { Table, Input, Button, Space, Tooltip, Modal, Tag } from "antd";
import { SearchOutlined, PlusOutlined, DownloadOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined } from "@ant-design/icons";

import { FeriadoAgenciaDTO, FeriadoDTO, insertFeriadoDTO } from "../../types/feriado";
import { FeriadoAgrupadoResponseDTO } from "../../types/agenciaFeriado";
import { createFeriado, updateFeriado, deleteFeriado } from "../../services/feriadoService";
import { getAllAgenciasFeriado } from "../../services/agenciaFeriadoService";

import FormFeriado from "./components/feriados/formFeriado";
import { exportToExcel, estadoTexto, fechaTexto } from "../../utils/exportExcel";

const Feriado = () => {
    const [searchText, setSearchText] = useState("");
    const [isExporting, setIsExporting] = useState(false);
    const [feriadosData, setFeriadosData] = useState<FeriadoAgrupadoResponseDTO[] | null>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isModalUpdateOpen, setIsModalUpdateOpen] = useState(false);
    const [feriadoSeleccionado, setFeriadoSeleccionado] = useState<any | null>(null);

    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************
    ///////////  DATA DE AGENCIAS FERIADOS  /////////////
    const { data: dataAgenciasFeriado, isLoading: dataAgenciasFeriadoLoading, execute: dataAgenciasFeriadoExecute } = useService<FeriadoAgrupadoResponseDTO[]>(
        getAllAgenciasFeriado,
        [],
        []
    );
    useEffect(() => {
        dataAgenciasFeriadoExecute();
    }, []);
    console.log("DATA AGENCIAS FERIADOS FERIADOS SA: ", dataAgenciasFeriado);

    ///////////  DATA DE FERIADOS  /////////////
    useEffect(() => {
        // Función que simula la petición al backend/SP
        const cargarDataArtificial = () => {
            setIsLoading(true);
            // const mockData = [
            //     { fechaID: 1, fecha: new Date(), descripcion: "Feriado 1", esNacional: true, estado: "Activo" },
            //     { fechaID: 2, fecha: new Date(), descripcion: "Feriado 2", esNacional: true, estado: "Activo" },
            //     { fechaID: 3, fecha: new Date(), descripcion: "Feriado 3", esNacional: true, estado: "Activo" },
            //     { fechaID: 4, fecha: new Date(), descripcion: "Feriado 4", esNacional: true, estado: "Activo" },
            // ];
            // Simulamos un retraso de red de 1 segundo
            setTimeout(() => {
                setFeriadosData(dataAgenciasFeriado);
                setIsLoading(false);
            }, 1000);
        };

        cargarDataArtificial();
    }, [dataAgenciasFeriado]);

    ///////////  MODAL CREATE  /////////////
    const createModal = () => {
        setFeriadoSeleccionado(null); // Data vacía porque es registro nuevo
        setIsModalOpen(true);
    };

    ///////////  MODAL UPDATE  /////////////
    const modalUpdate = (record: any) => {
        console.log("VER RECORD:", record);
        setFeriadoSeleccionado(record); // Pasamos los datos de la fila a editar
        setIsModalUpdateOpen(true);
    };

    ///////////  MODAL CERRAR  /////////////
    const modalClose = () => {
        setIsModalOpen(false);
        setIsModalUpdateOpen(false);
        setFeriadoSeleccionado(null);
    };

    ///////////  CREAR FERIADO  /////////////
    const handleFeriadoCreate = async (data: any) => {
        console.log("Creando Feriado:", data);
        try {
            setIsSaving(true);
            // 🚀 Construimos el payload plano y exacto con mayúsculas para el InsertFeriadoDTO de .NET
            const payloadBackend = {
                Fecha: data.fecha,
                Descripcion: data.descripcion,
                EsNacional: data.esNacional, // Ya es un number (1 o 0) gracias al formulario
                Estado: data.estado || "V",
                // Extraemos los IDs mapeados desde los objetos del DTO
                AgenciasID: data.feriadoAgencia
                    ? data.feriadoAgencia.map((ag: any) => ag.agenciaID || ag.id || ag)
                    : []
            };

            console.log("Payload final enviado al API de .NET:", payloadBackend);
            await createFeriado(payloadBackend as any);
            modalClose();
            // Alerta de éxito
            Swal.fire({
                title: "¡Guardado exitoso!",
                text: "El registro ha sido guardado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb", // Color azul personalizado (Match con Tailwind bg-blue-600)
                // timer: 2500,
                timerProgressBar: true
            });
            // Cargar nuevamente los datos
            dataAgenciasFeriadoExecute();
        }
        catch (error) {
            console.error("Error al crear Feriado:", error);
            Swal.fire({
                title: "Error al guardar",
                text: "No se pudo registrar la Feriado. Inténtalo de nuevo.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        }
        finally {
            dataAgenciasFeriadoExecute();
            setIsSaving(false);
        }
    };

    ///////////  UPDATE FERIADO  /////////////
    const handleFeriadoUpdate = async (data: insertFeriadoDTO) => {
        console.log("Actualizando Feriado:", data, feriadoSeleccionado?.feriadoID);
        // Obtenemos el ID desde nuestro estado donde guardamos la fila seleccionada
        const fechaID = feriadoSeleccionado?.feriadoID;
        console.log("ID del registro a actualizar: ", fechaID);
        if (!fechaID) {
            Swal.fire({
                title: "Error",
                text: "No se pudo identificar el ID del registro a actualizar.",
                icon: "error"
            });
            return;
        }
        console.log("Actualizando Feriado ID:", fechaID, "con nueva data:", data);

        try {
            setIsSaving(true);

            // 🚀 Construimos el payload plano con PascalCase alineado a tu backend de .NET
            const payloadBackend = {
                FechaID: fechaID,
                Fecha: data.fecha,
                Descripcion: data.descripcion,
                EsNacional: data.esNacional, // Se mantiene el number (1 o 0)
                Estado: feriadoSeleccionado?.estado || "V",
                // Extraemos el listado de agencias seleccionadas
                AgenciasID: data.feriadoAgencia
                    ? data.feriadoAgencia.map((ag: any) => ag.agenciaID || ag.id || ag)
                    : []
            };

            console.log("Payload enviado al API de actualización:", payloadBackend);

            // Invocamos tu servicio real pasando el payload estructurado y su identificador
            await updateFeriado(payloadBackend as any, fechaID);
            modalClose();
            // Alerta de éxito
            Swal.fire({
                title: "¡Actualización exitosa!",
                text: "Los datos de la Feriado se han actualizado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                // timer: 2500,
                timerProgressBar: true
            });

            // Cargar nuevamente los datos
            dataAgenciasFeriadoExecute();
        } catch (error) {
            console.error("Error al actualizar Feriado:", error);
            Swal.fire({
                title: "Error al actualizar",
                text: "Ocurrió un problema al guardar los cambios.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        } finally {
            dataAgenciasFeriadoExecute();
            setIsSaving(false);
        }
    };

    ///////////  DELETE FERIADO  /////////////
    const handleDeleteFeriado = async (record: FeriadoAgrupadoResponseDTO) => {
        console.log("Eliminando Feriado:", record);
        Swal.fire({
            title: "¿Está seguro?",
            text: `Vas a borrar definitivamente la Feriado "${record.fecha}". Esta acción no se puede deshacer.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
            reverseButtons: true // Pone el botón de confirmar a la derecha (estándar UX)
        }).then(async (result) => {
            // 2. Si el usuario confirma la acción
            if (result.isConfirmed) {
                try {
                    setIsLoading(true); // Bloqueamos la tabla con su spinner nativo

                    // Ejecutamos el servicio pasando el ID correspondiente
                    await deleteFeriado(record.feriadoID);

                    // Alerta de éxito total
                    Swal.fire({
                        title: "¡Eliminado con éxito!",
                        text: "El registro ha sido removido del sistema.",
                        icon: "success",
                        confirmButtonColor: "#2563eb",
                        // timer: 2000,
                        timerProgressBar: true
                    });

                    // Refrescamos la data desde el SP / Backend
                    dataAgenciasFeriadoExecute();
                } catch (error) {
                    console.error("Error al eliminar Feriado:", error);
                    Swal.fire({
                        title: "Error al intentar eliminar",
                        text: "No se pudo procesar la solicitud. Inténtalo más tarde.",
                        icon: "error",
                        confirmButtonColor: "#ef4444"
                    });
                } finally {
                    setIsLoading(false); // Liberamos el estado de carga de la tabla
                }
            }
        });
    };

    ///////////  DATATABLE  /////////////
    const columns: ColumnType<FeriadoAgrupadoResponseDTO>[] = [
        {
            title: "Fecha",
            dataIndex: "fecha",
            key: "fecha",
            render: (text) => {
                // Si viene un string con fecha y hora, extraemos solo la fecha (YYYY-MM-DD o MM/DD/YYYY)
                const fechaTexto = typeof text === "string" ? text.split(" ")[0] : text;

                // Formateamos para asegurar consistencia visual legible
                const fechaFormateada = fechaTexto instanceof Date
                    ? fechaTexto.toLocaleDateString("es-EC")
                    : fechaTexto;

                return <span className="text-[10px] font-semibold text-slate-700 tracking-wide">{fechaFormateada}</span>;
            },
        },
        {
            title: "Agencias",
            dataIndex: "agencias", // 👈 Cambiado para mapear el arreglo completo de agencias de la fila
            key: "agencias",
            width: 100,
            render: (agencias: any[]) => (
                <Space size={[0, 6]} wrap>
                    {agencias && agencias.length > 0 ? (
                        agencias.map((ag) => {
                            const nombreLimpio = ag.agenciaNombre
                                ? ag.agenciaNombre.replace(/COOPERATIVA DE AHORRO Y CREDITO CREDIAMIGO LTDA\s*-\s*/gi, "")
                                : "Sin nombre";

                            return (
                                <Tag
                                    key={ag.agenciaID}
                                    // Eliminamos el color nativo para usar la paleta exacta de Tailwind
                                    className="text-[10px] bg-slate-100 text-slate-600 border-slate-200/70 rounded-lg font-medium px-2.5 py-0.5 shadow-sm"
                                >
                                    {nombreLimpio}
                                </Tag>
                            );
                        })
                    ) : (
                        <span className="text-[10px] text-slate-400 italic">No asignadas</span>
                    )}
                </Space>
            ),
        },
        {
            title: "Descripción",
            dataIndex: "descripcion",
            key: "descripcion",
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
        },
        {
            title: "Estado",
            dataIndex: "estado",
            key: "estado",
            render: (estado: string) => {
                const esActivo = estado === "V";
                return (
                    <Tag
                        className={`text-[10px] rounded-lg font-semibold px-2.5 py-0.5 border-none shadow-sm ${esActivo
                            ? "bg-green-50 text-green-600"
                            : "bg-red-50 text-red-600"
                            }`}
                    >
                        {esActivo ? "Activo" : "Inactivo"}
                    </Tag>
                );
            }
        },
        {
            title: "Acciones",
            key: "acciones",
            className: "text-center",
            width: 90,
            render: (_, record) => (
                <Space size="small" className="justify-center">
                    <Tooltip title="Editar">
                        <Button
                            type="text"
                            icon={<EditOutlined className="text-blue-600 hover:text-blue-800 text-sm" />}
                            onClick={() => modalUpdate(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Eliminar">
                        <Button
                            type="text"
                            icon={<DeleteOutlined className="text-red-500 hover:text-red-700 text-sm" />}
                            onClick={() => {
                                handleDeleteFeriado(record);
                                console.log("Eliminar Agencia: ", record);
                            }}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    ///////////  FILTRADO DE BUSCADOR  /////////////
    const dataFiltrada = (feriadosData || []).filter((item) =>
        item.descripcion.toString().includes(searchText.toString())
    );

    ///////////  EXPORTAR A EXCEL  /////////////
    const handleExportExcel = async () => {
        if (!dataFiltrada.length) {
            toast.info("No hay registros para exportar.");
            return;
        }
        setIsExporting(true);
        try {
            await exportToExcel({
                fileName: "Feriados",
                title: "Listado de Feriados",
                data: dataFiltrada,
                columns: [
                    { header: "Fecha", value: (r) => fechaTexto(r.fecha), width: 14 },
                    { header: "Descripción", key: "descripcion" },
                    {
                        header: "Agencias",
                        // El arreglo de agencias se aplana en una sola celda separada por comas
                        value: (r) =>
                            r.agencias?.length
                                ? r.agencias
                                    .map((ag: any) =>
                                        (ag.agenciaNombre || "Sin nombre").replace(
                                            /COOPERATIVA DE AHORRO Y CREDITO CREDIAMIGO LTDA\s*-\s*/gi,
                                            ""
                                        )
                                    )
                                    .join(", ")
                                : "No asignadas",
                        width: 45,
                    },
                    { header: "Estado", value: (r) => estadoTexto(r.estado), width: 12 },
                ],
            });
        } catch (error) {
            console.error("Error al exportar feriados:", error);
            toast.error("Ocurrió un error al generar el Excel.");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="space-y-2 p-1">
            {/* BLOQUE 1: Encabezado de Página */}
            <div className="bg-white rounded-2xl p-3 shadow-sm hover:shadow-md border border-slate-100 border-l-8 border-l-blue-600 flex flex-col md:flex-row md:items-center md:justify-between gap-2 transition-all duration-300">
                <div className="flex items-center space-x-2">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-2 rounded-xl flex items-center justify-center shadow-inner border border-blue-200/50">
                        <FolderOpenOutlined className="text-blue-600 text-lg transition-transform duration-300 hover:scale-110" />
                    </div>
                    <div className="space-y-0.5">
                        <h1 className="text-base md:text-lg font-black text-slate-800 tracking-tight leading-none">
                            Feriados
                        </h1>
                        <p className="text-[10px] text-slate-400 font-medium">
                            Gestión y administración de feriados de la cooperativa
                        </p>
                    </div>
                </div>
            </div>

            {/* BLOQUE 2: Contenido Principal (Barra de Herramientas + Tabla de Antd) */}
            <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100 space-y-2">
                {/* BARRA DE FILTROS Y ACCIONES SUPERIORES */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                    <Input
                        placeholder="Buscar agencia por nombre o ubicación..."
                        prefix={<SearchOutlined className="text-gray-400" />}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        className="w-full sm:w-64 rounded-lg"
                        allowClear
                        size="middle"
                    />

                    <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
                        <Button
                            icon={<DownloadOutlined />}
                            loading={isExporting}
                            className="border-slate-300 rounded-lg text-slate-600 font-medium hover:text-blue-600"
                            size="middle"
                            onClick={handleExportExcel}
                        >
                            Exportar
                        </Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg font-medium shadow-sm"
                            size="middle"
                            onClick={createModal}
                        >
                            Nueva Feriado
                        </Button>
                    </div>
                </div>
                {/* TABLA CONTENEDORA */}
                <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                    <Table
                        // dataSource={datagetAllAgencias} // <--- Descomenta para pasar la data real
                        dataSource={dataFiltrada} // Array vacío temporal para previsualización
                        columns={columns}
                        rowKey={(record) => record.feriadoID}
                        size="small"
                        loading={isLoading}
                        scroll={{ x: "max-content" }}
                        locale={{ emptyText: "No hay registros disponibles" }}
                        pagination={{
                            defaultPageSize: 10,
                            showSizeChanger: true,
                            pageSizeOptions: ["10", "12", "20", "50"],
                            showTotal: (total, range) => `Registros ${range[0]}-${range[1]} de ${total}`,
                        }}
                    />
                </div>

                {/* LLAMADO DE COMPONENTE FORMAGENCIA */}
                {isModalOpen && (
                    <FormFeriado
                        data={null}
                        onClose={modalClose}
                        onSave={handleFeriadoCreate}
                    />
                )}
                {isModalUpdateOpen && (
                    <FormFeriado
                        data={feriadoSeleccionado}
                        // data={feriadosData}
                        onClose={modalClose}
                        onSave={handleFeriadoUpdate}
                    />
                )}
            </div>
            <ToastContainer position="top-right" autoClose={3000} />
        </div>
    );
};

export default Feriado;