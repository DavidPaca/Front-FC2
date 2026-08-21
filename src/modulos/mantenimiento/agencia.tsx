import React, { useEffect, useState, useRef } from "react";
import useService from "../../hooks/useService";
import { DataGrid, Popup, SelectBox } from "devextreme-react";
import { Column, ColumnChooser, Editing, Pager, Paging, Texts, TotalItem, Button as GridButton, Summary } from "devextreme-react/data-grid";
import { toast, ToastContainer } from "react-toastify";
import Swal from "sweetalert2";
import { ColumnType } from "antd/es/table";

import { Table, Input, Button, Space, Tooltip, Modal } from "antd";
import { SearchOutlined, PlusOutlined, DownloadOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined } from "@ant-design/icons";

import { AgenciaDTO, insertAgenciaDTO } from "../../types/agencia";
import { getAllAgencias, createAgencia, updateAgencia, deleteAgencia } from "../../services/agenciaService";

import FormAgencia from "./components/agencia/formAgencia";
import { exportToExcel } from "../../utils/exportExcel";

const Agencia = () => {
    // Estados temporales para control de búsquedas (conecta con tu lógica real)
    const [searchText, setSearchText] = useState("");
    const [isExporting, setIsExporting] = useState(false);
    const [agenciasData, setAgenciasData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isModalUpdateOpen, setIsModalUpdateOpen] = useState(false);

    const [agenciaSeleccionada, setAgenciaSeleccionada] = useState<any | null>(null);

    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************

    ///////////  DATA DE AGENCIAS  /////////////
    const { data: dataAgencias, isLoading: dataAgenciasLoading, execute: dataAgenciasExecute } = useService<AgenciaDTO[]>(
        getAllAgencias,
        [],
        []
    );

    useEffect(() => {
        // Función que simula la petición al backend/SP
        const cargarDataArtificial = () => {
            setIsLoading(true);
            // const mockData = [
            //     { agenciaID: 1, nombre: "Agencia Matriz Quito", direccion: "Av. Amazonas N32-120 y La Niña", horarioAtencion: "08:00 - 17:00", provinciaNombre: "Pichincha", cantonNombre: "Quito", parroquiaNombre: "Mariscal Sucre" },
            //     { agenciaID: 2, nombre: "Agencia El Condado", direccion: "Centro Comercial El Condado, Local 14", horarioAtencion: "09:00 - 18:30", provinciaNombre: "Pichincha", cantonNombre: "Quito", parroquiaNombre: "El Condado" },
            //     { agenciaID: 3, nombre: "Agencia Centro Histórico", direccion: "Guayaquil N4-22 y Chile", horarioAtencion: "08:30 - 16:30", provinciaNombre: "Pichincha", cantonNombre: "Quito", parroquiaNombre: "Centro Histórico" },
            //     { agenciaID: 4, nombre: "Agencia Riobamba Centro", direccion: "Av. Daniel León Borja y Carlos Zambrano", horarioAtencion: "08:00 - 16:30", provinciaNombre: "Chimborazo", cantonNombre: "Riobamba", parroquiaNombre: "Maldonado" },
            //     { agenciaID: 5, nombre: "Agencia Guayaquil Sur", direccion: "Av. 25 de Julio y Roberto Serrano", horarioAtencion: "09:00 - 17:00", provinciaNombre: "Guayas", cantonNombre: "Guayaquil", parroquiaNombre: "Ximena" }
            // ];
            // Simulamos un retraso de red de 1 segundo
            setTimeout(() => {
                // setAgenciasData(dataAgencias ? dataAgencias : mockData);
                setAgenciasData(dataAgencias ? dataAgencias : []);
                setIsLoading(false);
            }, 1000);
        };

        cargarDataArtificial();
    }, [dataAgencias]);
    // console.log("AGENCIAS DATA DATA DE DATATABLE: ", dataAgencias);

    // Funciones controladoras
    ///////////  MODAL CREATE  /////////////
    const createModal = () => {
        setAgenciaSeleccionada(null); // Data vacía porque es registro nuevo
        setIsModalOpen(true);
    };

    ///////////  MODAL UPDATE  /////////////
    const modalUpdate = (record: any) => {
        setAgenciaSeleccionada(record); // Pasamos los datos de la fila a editar
        // console.log("DATOS AGENCIA EN LA OPCION DE EDITAR (MODAL UPDATE): ", record);
        setIsModalUpdateOpen(true);
    };

    ///////////  MODAL CERRAR  /////////////
    const modalClose = () => {
        setIsModalOpen(false);
        setIsModalUpdateOpen(false);
        setAgenciaSeleccionada(null);
    };

    ///////////  CREAR AGENCIA  /////////////
    const handleAgenciaCreate = async (data: insertAgenciaDTO) => {
        // console.log("Creando Agencia:", data);
        try {
            setIsSaving(true); // Activamos el estado de carga
            await createAgencia(data);
            modalClose();
            // Alerta de éxito
            Swal.fire({
                title: "¡Guardado exitoso!",
                text: "La nueva agencia ha sido registrada correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb", // Color azul personalizado (Match con Tailwind bg-blue-600)
                // timer: 2500,
                timerProgressBar: true
            });
            // Cargar nuevamente los datos
            dataAgenciasExecute();
        } catch (error) {
            console.error("Error al crear agencia:", error);
            Swal.fire({
                title: "Error al guardar",
                text: "No se pudo registrar la agencia. Inténtalo de nuevo.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        } finally {
            setIsSaving(false);
        }
    };

    ///////////  AGENCIA UPDATE  /////////////
    const handleAgenciaUpdate = async (data: insertAgenciaDTO) => {
        // console.log("Actualizando Agencia:", data, agenciaSeleccionada?.agenciaID);
        try {
            setIsSaving(true);
            // Asegúrate de importar e implementar tu función real 'updateAgencia' en tus servicios
            await updateAgencia(data, agenciaSeleccionada.agenciaID);
            modalClose();
            // Alerta de éxito
            Swal.fire({
                title: "¡Actualización exitosa!",
                text: "Los datos de la agencia se han actualizado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                // timer: 2500,
                timerProgressBar: true
            });

            // Cargar nuevamente los datos
            dataAgenciasExecute();
        } catch (error) {
            console.error("Error al actualizar agencia:", error);
            Swal.fire({
                title: "Error al actualizar",
                text: "Ocurrió un problema al guardar los cambios.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        } finally {
            setIsSaving(false);
        }
    };

    ///////////  AGENCIA DELETE  /////////////
    const handleAgenciaDelete = async (record: AgenciaDTO) => {
        // 1. Mostrar confirmación previa al usuario
        Swal.fire({
            title: "¿Firme en eliminar esta agencia?",
            text: `Vas a borrar definitivamente la "${record.nombre}". Esta acción no se puede deshacer.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444", // Rojo peligro
            cancelButtonColor: "#64748b",  // Slate text-muted
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
            reverseButtons: true // Pone el botón de confirmar a la derecha (estándar UX)
        }).then(async (result) => {
            // 2. Si el usuario confirma la acción
            if (result.isConfirmed) {
                try {
                    setIsLoading(true); // Bloqueamos la tabla con su spinner nativo

                    // Ejecutamos el servicio pasando el ID correspondiente
                    await deleteAgencia(record.agenciaID);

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
                    dataAgenciasExecute();
                } catch (error) {
                    console.error("Error al eliminar agencia:", error);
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
    const columns: ColumnType<AgenciaDTO>[] = [
        {
            title: "Nombre",
            dataIndex: "nombre",
            key: "nombre",
            sorter: (a, b) => a.nombre.localeCompare(b.nombre),
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Dirección",
            dataIndex: "direccion",
            key: "direccion",
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
        },
        {
            title: "Atención",
            dataIndex: "horarioNombre",
            key: "horarioNombre",
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
        },
        {
            title: "Provincia",
            dataIndex: "provinciaNombre",
            key: "provinciaNombre",
            sorter: (a, b) => a.provinciaNombre.localeCompare(b.provinciaNombre),
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Cantón",
            dataIndex: "cantonNombre",
            key: "cantonNombre",
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Parroquia",
            dataIndex: "parroquiaNombre",
            key: "parroquiaNombre",
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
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
                                handleAgenciaDelete(record);
                                console.log("Eliminar Agencia: ", record);
                            }}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    ///////////  FILTRADO DE BUSCADOR  /////////////
    const dataFiltrada = agenciasData.filter((item) =>
        item.nombre.toLowerCase().includes(searchText.toLowerCase()) ||
        item.provinciaNombre.toLowerCase().includes(searchText.toLowerCase()) ||
        item.cantonNombre.toLowerCase().includes(searchText.toLowerCase())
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
                fileName: "Agencias",
                title: "Listado de Agencias",
                data: dataFiltrada,
                columns: [
                    { header: "Nombre", key: "nombre" },
                    { header: "Dirección", key: "direccion" },
                    { header: "Atención", key: "horarioNombre" },
                    { header: "Provincia", key: "provinciaNombre" },
                    { header: "Cantón", key: "cantonNombre" },
                    { header: "Parroquia", key: "parroquiaNombre" },
                ],
            });
        } catch (error) {
            console.error("Error al exportar agencias:", error);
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
                            Agencias
                        </h1>
                        <p className="text-[10px] text-slate-400 font-medium">
                            Gestión y administración de agencias de la cooperativa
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
                            Nueva Agencia
                        </Button>
                    </div>
                </div>

                {/* TABLA CONTENEDORA */}
                <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                    <Table
                        // dataSource={dataAgencias} // <--- Descomenta para pasar la data real
                        dataSource={dataFiltrada} // Array vacío temporal para previsualización
                        columns={columns}
                        rowKey={(record) => record.agenciaID || record.nombre}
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
                    <FormAgencia
                        data={null}
                        onClose={modalClose}
                        onSave={handleAgenciaCreate}
                    />
                )}
                {isModalUpdateOpen && (
                    <FormAgencia
                        data={agenciaSeleccionada}
                        onClose={modalClose}
                        // onSave={handleAgenciaUpdate}
                        onSave={handleAgenciaUpdate}
                    />
                )}

            </div>
            <ToastContainer position="top-right" autoClose={3000} />
        </div>
    );
};

export default Agencia;