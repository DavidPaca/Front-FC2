import React, { useEffect, useState } from "react";
import useService from "../../hooks/useService";
import { toast, ToastContainer } from "react-toastify";
import Swal from "sweetalert2";
import { ColumnType } from "antd/es/table";

import { Table, Input, Button, Space, Tooltip } from "antd";
import { SearchOutlined, PlusOutlined, DownloadOutlined, EditOutlined, DeleteOutlined, BankOutlined } from "@ant-design/icons";

import { EntidadFinancieraDTO, insertEntidadFinancieraDTO } from "../../types/entidadFinanciera";
import { getAllEntidadesFinancieras, createEntidadFinanciera, updateEntidadFinanciera, deleteEntidadFinanciera } from "../../services/entidadFinancieraService";

import FormEntidadFinanciera from "./components/entidadFinanciera/formEntidadFinanciera";
import { exportToExcel } from "../../utils/exportExcel";

const EntidadFinanciera = () => {
    // Estados temporales para control de búsquedas (conecta con tu lógica real)
    const [searchText, setSearchText] = useState("");
    const [isExporting, setIsExporting] = useState(false);
    const [entidadesData, setEntidadesData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isModalUpdateOpen, setIsModalUpdateOpen] = useState(false);

    const [entidadSeleccionada, setEntidadSeleccionada] = useState<any | null>(null);

    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************

    ///////////  DATA DE ENTIDADES FINANCIERAS  /////////////
    const { data: dataEntidades, isLoading: dataEntidadesLoading, execute: dataEntidadesExecute } = useService<EntidadFinancieraDTO[]>(
        getAllEntidadesFinancieras,
        [],
        []
    );

    useEffect(() => {
        // Función que simula la petición al backend/SP
        const cargarDataArtificial = () => {
            setIsLoading(true);
            // const mockData = [
            //     { entidadFinancieraID: 1, nombre: "Banco del Pacífico", ruc: "1790000000001", direccion: "Av. Amazonas N32-120", contacto: "María Andrade", cuentaCorriente: "1234567890", cuentaAhorros: "0987654321" },
            //     { entidadFinancieraID: 2, nombre: "Banco Pichincha", ruc: "1790010937001", direccion: "Av. 12 de Octubre y Cordero", contacto: "Carlos Vera", cuentaCorriente: "2233445566", cuentaAhorros: "" },
            //     { entidadFinancieraID: 3, nombre: "Cooperativa JEP", ruc: "0190115798001", direccion: "Gran Colombia 8-40 y Luis Cordero", contacto: "Ana Peralta", cuentaCorriente: "", cuentaAhorros: "5566778899" }
            // ];
            // Simulamos un retraso de red de 1 segundo
            setTimeout(() => {
                // setEntidadesData(dataEntidades ? dataEntidades : mockData);
                setEntidadesData(dataEntidades ? dataEntidades : []);
                setIsLoading(false);
            }, 1000);
        };

        cargarDataArtificial();
    }, [dataEntidades]);

    // Funciones controladoras
    ///////////  MODAL CREATE  /////////////
    const createModal = () => {
        setEntidadSeleccionada(null); // Data vacía porque es registro nuevo
        setIsModalOpen(true);
    };

    ///////////  MODAL UPDATE  /////////////
    const modalUpdate = (record: any) => {
        setEntidadSeleccionada(record); // Pasamos los datos de la fila a editar
        setIsModalUpdateOpen(true);
    };

    ///////////  MODAL CERRAR  /////////////
    const modalClose = () => {
        setIsModalOpen(false);
        setIsModalUpdateOpen(false);
        setEntidadSeleccionada(null);
    };

    ///////////  CREAR ENTIDAD FINANCIERA  /////////////
    const handleEntidadCreate = async (data: insertEntidadFinancieraDTO) => {
        try {
            setIsSaving(true); // Activamos el estado de carga
            await createEntidadFinanciera(data);
            modalClose();
            // Alerta de éxito
            Swal.fire({
                title: "¡Guardado exitoso!",
                text: "La nueva entidad financiera ha sido registrada correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb", // Color azul personalizado (Match con Tailwind bg-blue-600)
                timerProgressBar: true
            });
            // Cargar nuevamente los datos
            dataEntidadesExecute();
        } catch (error) {
            console.error("Error al crear entidad financiera:", error);
            Swal.fire({
                title: "Error al guardar",
                text: "No se pudo registrar la entidad financiera. Inténtalo de nuevo.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        } finally {
            setIsSaving(false);
        }
    };

    ///////////  ENTIDAD FINANCIERA UPDATE  /////////////
    const handleEntidadUpdate = async (data: insertEntidadFinancieraDTO) => {
        try {
            setIsSaving(true);
            await updateEntidadFinanciera(data, entidadSeleccionada.entidadFinancieraID);
            modalClose();
            // Alerta de éxito
            Swal.fire({
                title: "¡Actualización exitosa!",
                text: "Los datos de la entidad financiera se han actualizado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                timerProgressBar: true
            });

            // Cargar nuevamente los datos
            dataEntidadesExecute();
        } catch (error) {
            console.error("Error al actualizar entidad financiera:", error);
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

    ///////////  ENTIDAD FINANCIERA DELETE  /////////////
    const handleEntidadDelete = async (record: EntidadFinancieraDTO) => {
        // 1. Mostrar confirmación previa al usuario
        Swal.fire({
            title: "¿Firme en eliminar esta entidad?",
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
                    await deleteEntidadFinanciera(record.entidadFinancieraID);

                    // Alerta de éxito total
                    Swal.fire({
                        title: "¡Eliminado con éxito!",
                        text: "El registro ha sido removido del sistema.",
                        icon: "success",
                        confirmButtonColor: "#2563eb",
                        timerProgressBar: true
                    });

                    // Refrescamos la data desde el SP / Backend
                    dataEntidadesExecute();
                } catch (error) {
                    console.error("Error al eliminar entidad financiera:", error);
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
    const columns: ColumnType<EntidadFinancieraDTO>[] = [
        {
            title: "Entidad",
            dataIndex: "nombre",
            key: "nombre",
            sorter: (a, b) => a.nombre.localeCompare(b.nombre),
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "RUC",
            dataIndex: "ruc",
            key: "ruc",
            render: (text) => <span className="text-[10px] text-slate-600 font-mono">{text || "—"}</span>,
        },
        {
            title: "Contacto",
            dataIndex: "contacto",
            key: "contacto",
            render: (text) => <span className="text-[10px] text-slate-600">{text || "—"}</span>,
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
                            onClick={() => handleEntidadDelete(record)}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    ///////////  FILTRADO DE BUSCADOR  /////////////
    const dataFiltrada = entidadesData.filter((item) =>
        item.nombre?.toLowerCase().includes(searchText.toLowerCase()) ||
        item.ruc?.toLowerCase().includes(searchText.toLowerCase()) ||
        item.contacto?.toLowerCase().includes(searchText.toLowerCase())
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
                fileName: "Entidades_Financieras",
                title: "Listado de Entidades Financieras",
                data: dataFiltrada,
                columns: [
                    { header: "Entidad", key: "nombre" },
                    { header: "RUC", key: "ruc", width: 16 },
                    { header: "Contacto", key: "contacto" },
                ],
            });
        } catch (error) {
            console.error("Error al exportar entidades financieras:", error);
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
                        <BankOutlined className="text-blue-600 text-lg transition-transform duration-300 hover:scale-110" />
                    </div>
                    <div className="space-y-0.5">
                        <h1 className="text-base md:text-lg font-black text-slate-800 tracking-tight leading-none">
                            Entidades Financieras
                        </h1>
                        <p className="text-[10px] text-slate-400 font-medium">
                            Gestión y administración de entidades financieras
                        </p>
                    </div>
                </div>
            </div>

            {/* BLOQUE 2: Contenido Principal (Barra de Herramientas + Tabla de Antd) */}
            <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100 space-y-2">

                {/* BARRA DE FILTROS Y ACCIONES SUPERIORES */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                    <Input
                        placeholder="Buscar entidad por nombre, RUC o contacto..."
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
                            Nueva Entidad
                        </Button>
                    </div>
                </div>

                {/* TABLA CONTENEDORA */}
                <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                    <Table
                        dataSource={dataFiltrada}
                        columns={columns}
                        rowKey={(record) => record.entidadFinancieraID || record.nombre}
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

                {/* LLAMADO DE COMPONENTE FORMENTIDADFINANCIERA */}
                {isModalOpen && (
                    <FormEntidadFinanciera
                        data={null}
                        onClose={modalClose}
                        onSave={handleEntidadCreate}
                    />
                )}
                {isModalUpdateOpen && (
                    <FormEntidadFinanciera
                        data={entidadSeleccionada}
                        onClose={modalClose}
                        onSave={handleEntidadUpdate}
                    />
                )}

            </div>
            <ToastContainer position="top-right" autoClose={3000} />
        </div>
    );
};

export default EntidadFinanciera;
