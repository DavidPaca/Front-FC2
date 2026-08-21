import React, { useEffect, useState, useRef } from "react";
import useService from "../../hooks/useService";
import { toast, ToastContainer } from "react-toastify";
import Swal from "sweetalert2";
import { ColumnType } from "antd/es/table";

import { Table, Input, Button, Space, Tooltip, Modal } from "antd";
import { SearchOutlined, PlusOutlined, DownloadOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined } from "@ant-design/icons";

import { BovedaDTO, insertBovedaDTO } from "../../types/boveda";
import { getAllBoveda, createBoveda, updateBoveda, deleteBoveda } from "../../services/bovedaService";

import FormBoveda from "./components/boveda/formBoveda";
import { exportToExcel } from "../../utils/exportExcel";

const Boveda = () => {
    const [searchText, setSearchText] = useState("");
    const [isExporting, setIsExporting] = useState(false);
    // const [bovedaData, setBovedaData] = useState<any[]>([]);
    const [bovedaData, setBovedaData] = useState<BovedaDTO[] | null>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isModalUpdateOpen, setIsModalUpdateOpen] = useState(false);

    const [bovedaSeleccionada, setBovedaSeleccionada] = useState<any | null>(null);

    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************

    ///////////  DATA DE BOVEDAS  /////////////
    const { data: dataBovedaAll, isLoading: dataBovedaLoading, execute: dataBovedaExecute } = useService<BovedaDTO[]>(
        getAllBoveda,
        [],
        []
    );
    useEffect(() => {
        // Función que simula la petición al backend/SP
        const cargarDataArtificial = () => {
            setIsLoading(true);
            // Simulamos un retraso de red de 1 segundo
            setTimeout(() => {
                setBovedaData(dataBovedaAll);
                setIsLoading(false);
            }, 1000);
        };
        cargarDataArtificial();
    }, [dataBovedaAll]);
    // console.log("DATA DE BOVEDAS DATA DATA DE DATATABLE BOVEDAS: ", dataBovedaAll);

    ///////////  MODAL CREATE  /////////////
    const createModal = () => {
        setBovedaSeleccionada(null); // Data vacía porque es registro nuevo
        setIsModalOpen(true);
    };

    ///////////  MODAL UPDATE  /////////////
    const modalUpdate = (record: any) => {
        setBovedaSeleccionada(record); // Pasamos los datos de la fila a editar
        setIsModalUpdateOpen(true);
    };

    ///////////  MODAL CERRAR  /////////////
    const modalClose = () => {
        setIsModalOpen(false);
        setIsModalUpdateOpen(false);
        setBovedaSeleccionada(null);
    };

    ///////////  CREAR BOVEDA  /////////////
    const handleBovedaCreate = async (data: insertBovedaDTO) => {
        // console.log("Creando Boveda:", data);
        try {
            setIsSaving(true);
            await createBoveda(data);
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
            dataBovedaExecute();
        }
        catch (error) {
            console.error("Error al crear Boveda:", error);
            Swal.fire({
                title: "Error al guardar",
                text: "No se pudo registrar la Boveda. Inténtalo de nuevo.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        }
        finally {
            setIsSaving(false);
        }
    };

    ///////////  UPDATE BOVEDA  /////////////
    const handleBovedaUpdate = async (data: insertBovedaDTO) => {
        console.log("Actualizando Boveda:", data, bovedaSeleccionada?.bovedaID);
        try {
            setIsSaving(true);
            // Asegúrate de importar e implementar tu función real 'updateBoveda' en tus servicios
            await updateBoveda(data, bovedaSeleccionada.bovedaID);
            modalClose();
            // Alerta de éxito
            Swal.fire({
                title: "¡Actualización exitosa!",
                text: "Los datos de la Boveda se han actualizado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                // timer: 2500,
                timerProgressBar: true
            });

            // Cargar nuevamente los datos
            dataBovedaExecute();
        } catch (error) {
            console.error("Error al actualizar Boveda:", error);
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

    ///////////  DELETE BOVEDA  /////////////
    const handleBovedaDelete = async (record: BovedaDTO) => {
        console.log("Eliminando Boveda:", record);
        Swal.fire({
            title: "¿Está seguro?",
            text: `Vas a borrar definitivamente la Boveda "${record.codigo}". Esta acción no se puede deshacer.`,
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
                    await deleteBoveda(record.bovedaID);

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
                    dataBovedaExecute();
                } catch (error) {
                    console.error("Error al eliminar Boveda:", error);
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
    const columns: ColumnType<BovedaDTO>[] = [
        {
            title: "Nombre de la Agencia",
            dataIndex: "agenciaNombre",
            key: "agenciaNombre",
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
        },
        {
            title: "Código de Bóveda",
            dataIndex: "codigo",
            key: "codigo",
            sorter: (a, b) => a.codigo.localeCompare(b.codigo),
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Responsable",
            dataIndex: "responsableNombre",
            key: "responsableNombre",
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
        },
        {
            title: "Cupo Inferior",
            dataIndex: "limiteInferior",
            key: "limiteInferior",
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
        },
        {
            title: "Cupo Superior",
            dataIndex: "limiteSuperior",
            key: "limiteSuperior",
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
        },
        {
            title: "Saldo Óptimo",
            dataIndex: "saldoOptimo",
            key: "saldoOptimo",
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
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
                                handleBovedaDelete(record);
                                console.log("Eliminar Agencia: ", record);
                            }}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    ///////////  FILTRADO DE BUSCADOR  /////////////
    const dataFiltrada = bovedaData?.filter((item) =>
        item.agenciaID.toString().includes(searchText.toString()) ||
        item.codigo.toString().includes(searchText.toString())
    );

    ///////////  EXPORTAR A EXCEL  /////////////
    const handleExportExcel = async () => {
        if (!dataFiltrada?.length) {
            toast.info("No hay registros para exportar.");
            return;
        }
        setIsExporting(true);
        try {
            await exportToExcel({
                fileName: "Bovedas",
                title: "Listado de Bóvedas",
                data: dataFiltrada,
                columns: [
                    { header: "Nombre de la Agencia", key: "agenciaNombre" },
                    { header: "Código de Bóveda", key: "codigo" },
                    { header: "Responsable", key: "responsableNombre" },
                    { header: "Cupo Inferior", key: "limiteInferior", format: "money" },
                    { header: "Cupo Superior", key: "limiteSuperior", format: "money" },
                    { header: "Saldo Óptimo", key: "saldoOptimo", format: "money" },
                ],
            });
        } catch (error) {
            console.error("Error al exportar bóvedas:", error);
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
                            Bóvedas
                        </h1>
                        <p className="text-[10px] text-slate-400 font-medium">
                            Gestión y administración de bóvedas de la cooperativa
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
                        // dataSource={datagetAllAgencias} // <--- Descomenta para pasar la data real
                        dataSource={dataFiltrada} // Array vacío temporal para previsualización
                        columns={columns}
                        // rowKey={(record) => record.agenciaID || record.nombre}
                        rowKey={(record) => record.bovedaID} // Usa bovedaID directo ya que es único y numérico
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
                    <FormBoveda
                        data={null}
                        onClose={modalClose}
                        onSave={handleBovedaCreate}
                    />
                )}
                {isModalUpdateOpen && (
                    <FormBoveda
                        data={bovedaSeleccionada}
                        onClose={modalClose}
                        onSave={handleBovedaUpdate}
                    />
                )
                }
            </div>
            <ToastContainer position="top-right" autoClose={3000} />
        </div>
    );
};

export default Boveda;