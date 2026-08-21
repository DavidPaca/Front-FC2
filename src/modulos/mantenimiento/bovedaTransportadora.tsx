import React, { useEffect, useState, useRef } from "react";
import useService from "../../hooks/useService";
import { toast, ToastContainer } from "react-toastify";
import Swal from "sweetalert2";
import { ColumnType } from "antd/es/table";

import { Table, Input, Button, Space, Tooltip, Modal, Tag } from "antd";
import { SearchOutlined, PlusOutlined, DownloadOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined } from "@ant-design/icons";

import { BovedaTransportadoraDTO, insertBovedaTransportadoraDTO } from "../../types/bovedaTransportadora";
import { getAllBovedaTransportadora, createBovedaTransportadora, updateBovedaTransportadora, deleteBovedaTransportadora } from "../../services/bovedaTransportadoraService";
import FormBovedaTransportadora from "./components/bovedaTransportadora/formBovedaTransportadora";
import { exportToExcel, estadoTexto } from "../../utils/exportExcel";

const BovedaTransportadora = () => {
    const [searchText, setSearchText] = useState("");
    const [isExporting, setIsExporting] = useState(false);
    const [bovedaTransportadoraData, setBovedaTransportadoraData] = useState<BovedaTransportadoraDTO[] | null>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isModalUpdateOpen, setIsModalUpdateOpen] = useState(false);

    const [bovedaTransportadoraSeleccionada, setBovedaTransportadoraSeleccionada] = useState<any | null>(null);


    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************
    ///////////  DATA DE BOVEDA TRANSPORTADORAS  /////////////
    const { data: dataBovedaTransportadora, isLoading: dataBovedaTransportadoraLoading, execute: dataBovedaTransportadoraExecute } = useService<BovedaTransportadoraDTO[]>(
        getAllBovedaTransportadora,
        [],
        []
    );
    useEffect(() => {
        dataBovedaTransportadoraExecute();
    }, []);
    // console.log("DATA BOVEDA TRANSPORTADORAS DATA DATA DE DATATABLE BOVEDA TRANSPORTADORAS: ", dataBovedaTransportadora);

    ///////////  DATA DE BOVEDA TRANSPORTADORAS  /////////////
    useEffect(() => {
        // Función que simula la petición al backend/SP
        const cargarDataArtificial = () => {
            setIsLoading(true);
            // const mockData = [
            //     { bovedaTransportadoraID: 1, agenciaID: 1, codigo: "BOV-001", estado: "Activo", cupoSuperior: 100, cupoInferior: 200, responsable: "Responsable 1", transportadoraID: 1, transportadoraNombre: "Transportadora 1", contacto: "09X XXX XXXX", frecuenciaTrasladoID: 1, frecuenciaTrasladoNombre: "Frecuencia 1", placa: "12345678" },
            //     { bovedaTransportadoraID: 2, agenciaID: 2, codigo: "BOV-002", estado: "Activo", cupoSuperior: 100, cupoInferior: 200, responsable: "Responsable 2", transportadoraID: 2, transportadoraNombre: "Transportadora 2", contacto: "09X XXX XXXX", frecuenciaTrasladoID: 2, frecuenciaTrasladoNombre: "Frecuencia 2", placa: "12345678" },
            //     { bovedaTransportadoraID: 3, agenciaID: 3, codigo: "BOV-003", estado: "Activo", cupoSuperior: 100, cupoInferior: 200, responsable: "Responsable 3", transportadoraID: 3, transportadoraNombre: "Transportadora 3", contacto: "09X XXX XXXX", frecuenciaTrasladoID: 3, frecuenciaTrasladoNombre: "Frecuencia 3", placa: "12345678" },
            // ];
            // Simulamos un retraso de red de 1 segundo
            setTimeout(() => {
                setBovedaTransportadoraData(dataBovedaTransportadora);
                setIsLoading(false);
            }, 1000);
        };
        cargarDataArtificial();
    }, [dataBovedaTransportadora]);

    ///////////  MODAL CREATE  /////////////
    const createModal = () => {
        setBovedaTransportadoraSeleccionada(null); // Data vacía porque es registro nuevo
        setIsModalOpen(true);
    };

    ///////////  MODAL UPDATE  /////////////
    const modalUpdate = (record: any) => {
        setBovedaTransportadoraSeleccionada(record); // Pasamos los datos de la fila a editar
        console.log('BOVEDA TRANSPORTADORA AAAA: ', record); 
        setIsModalUpdateOpen(true);
    };

    ///////////  MODAL CERRAR  /////////////
    const modalClose = () => {
        setIsModalOpen(false);
        setIsModalUpdateOpen(false);
        setBovedaTransportadoraSeleccionada(null);
    };

    ///////////  CREAR BOVEDA TRANSPORTADORA  /////////////
    // const handleBovedaTransportadoraCreate = async (data: insertBovedaTransportadoraDTO) => {
    const handleBovedaTransportadoraCreate = async (formData: any) => {
        console.log("Creando BovedaTransportadora:", formData);
        // alert("Creando BovedaTransportadora");
        try {
            setIsSaving(true);

            // 1. Desestructuramos y saneamos los datos para que coincidan con InsertBovedaTransportadoraDTO
            const payload = {
                agenciaID: Number(formData.agenciaID),
                codigo: String(formData.codigo || "").trim(),
                cupoSuperior: Number(formData.cupoSuperior || 0),
                cupoInferior: Number(formData.cupoInferior || 0),

                // SOLUCIÓN AL ERROR DE CONVERSIÓN: Forzamos string y extraemos el valor si viene de un Select de Antd
                responsableID: formData.responsableID && typeof formData.responsableID === 'object'
                    ? Number(formData.responsableID.value || formData.responsableID.label || "")
                    : Number(formData.responsableID || 0),

                transportadoraID: Number(formData.transportadoraID),
                contacto: String(formData.contacto || "").trim(),
                frecuenciaTrasladadoID: Number(formData.frecuenciaTrasladadoID || formData.frecuenciaID), // Mapeo con el backend
                placa: String(formData.placa || "").trim(),
                estado: String(formData.estado || "V").trim()
            };

            // await createBovedaTransportadora(data);
            await createBovedaTransportadora(payload);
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
            dataBovedaTransportadoraExecute();
        }
        catch (error) {
            console.error("Error al crear BovedaTransportadora:", error);
            Swal.fire({
                title: "Error al guardar",
                text: "No se pudo registrar la BovedaTransportadora. Inténtalo de nuevo.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        }
        finally {
            dataBovedaTransportadoraExecute();
            setIsSaving(false);
        }
    };

    ///////////  UPDATE BOVEDA TRANSPORTADORA  /////////////
    // const handleBovedaTransportadoraUpdate = async (data: insertBovedaTransportadoraDTO) => {
    const handleBovedaTransportadoraUpdate = async (formData: any) => {
        // console.log("Actualizando BovedaTransportadora:", data, bovedaTransportadoraSeleccionada.bovedaTransportadoraID);
        console.log("Actualizando BovedaTransportadora:", formData, bovedaTransportadoraSeleccionada.bovedaTransportadoraID);
        // Control de seguridad por si el ID no llega
        if (!bovedaTransportadoraSeleccionada.bovedaTransportadoraID) {
            toast.error("Error: El ID de la bóveda no es válido.");
            return;
        }
        try {
            setIsSaving(true);
            // Replicamos el saneamiento directo para el Update
            const payload = {
                agenciaID: Number(formData.agenciaID),
                codigo: String(formData.codigo || "").trim(),
                cupoSuperior: Number(formData.cupoSuperior || 0),
                cupoInferior: Number(formData.cupoInferior || 0),
                responsableID: formData.responsableID && typeof formData.responsableID === 'object'
                    ? Number(formData.responsableID.value || formData.responsableID.label || "")
                    : Number(formData.responsableID || 0),
                transportadoraID: Number(formData.transportadoraID),
                contacto: String(formData.contacto || "").trim(),
                frecuenciaTrasladadoID: Number(formData.frecuenciaTrasladadoID || formData.frecuenciaID),
                placa: String(formData.placa || "").trim(),
                estado: String(formData.estado || "V").trim()
            };

            await updateBovedaTransportadora(payload, bovedaTransportadoraSeleccionada.bovedaTransportadoraID);
            // Asegúrate de importar e implementar tu función real 'updateBovedaTransportadora' en tus servicios
            // await updateBovedaTransportadora(data, bovedaTransportadoraSeleccionada.bovedaTransportadoraID);
            modalClose();
            // Alerta de éxito
            Swal.fire({
                title: "¡Actualización exitosa!",
                text: "Los datos de la BovedaTransportadora se han actualizado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                // timer: 2500,
                timerProgressBar: true
            });
            // Cargar nuevamente los datos
            dataBovedaTransportadoraExecute();
        } catch (error) {
            console.error("Error al actualizar BovedaTransportadora:", error);
            Swal.fire({
                title: "Error al actualizar",
                text: "Ocurrió un problema al guardar los cambios.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        } finally {
            dataBovedaTransportadoraExecute();
            setIsSaving(false);
        }
    };

    ///////////  DELETE BOVEDA TRANSPORTADORA  /////////////
    const handleBovedaTransportadoraDelete = async (record: BovedaTransportadoraDTO) => {
        console.log("Eliminando BovedaTransportadora:", record);
        Swal.fire({
            title: "¿Está seguro?",
            text: `Vas a borrar definitivamente la BovedaTransportadora "${record.codigo}". Esta acción no se puede deshacer.`,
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
                    await deleteBovedaTransportadora(record.bovedaTransportadoraID);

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
                    dataBovedaTransportadoraExecute();
                } catch (error) {
                    console.error("Error al eliminar BovedaTransportadora:", error);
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
    const columns: ColumnType<BovedaTransportadoraDTO>[] = [
        {
            title: "Estado",
            dataIndex: "estado",
            key: "estado",
            render: (estado: string) => {
                const color = estado === "V" ? "green" : "red";
                const texto = estado === "V" ? "Activo" : "Inactivo";
                return (
                    <Tag color={color} className="text-[10px] rounded-md font-medium px-2">
                        {texto}
                    </Tag>
                );
            }
        },
        {
            title: "Código",
            dataIndex: "codigo",
            key: "codigo",
            sorter: (a, b) => a.codigo.localeCompare(b.codigo),
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Agencia",
            dataIndex: "agenciaNombre",
            key: "agenciaNombre",
            width: 200,
            render: (text) => <span className="text-[10px] text-slate-600">{text}</span>,
        },
        {
            title: "Cupo Superior",
            dataIndex: "cupoSuperior",
            key: "cupoSuperior",
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Cupo Inferior",
            dataIndex: "cupoInferior",
            key: "cupoInferior",
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Responsable ETV",
            dataIndex: "responsable",
            key: "responsable",
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Frecuencia",
            dataIndex: "frecuenciaTrasladoNombre",
            key: "frecuenciaTrasladoNombre",
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Contacto",
            dataIndex: "contacto",
            key: "contacto",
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
                                handleBovedaTransportadoraDelete(record);
                                console.log("Eliminar Agencia: ", record);
                            }}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    ///////////  FILTRADO DE BUSCADOR  /////////////
    const dataFiltrada = bovedaTransportadoraData?.filter((item) =>
        item.codigo.toString().includes(searchText.toString()) ||
        item.transportadoraNombre.toString().includes(searchText.toString()) ||
        item.contacto.toString().includes(searchText.toString()) ||
        item.frecuenciaTrasladoNombre.toString().includes(searchText.toString())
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
                fileName: "Bovedas_Transportadoras",
                title: "Listado de Bóvedas Transportadoras",
                data: dataFiltrada,
                columns: [
                    { header: "Estado", value: (r) => estadoTexto(r.estado), width: 12 },
                    { header: "Código", key: "codigo" },
                    { header: "Agencia", key: "agenciaNombre" },
                    { header: "Cupo Superior", key: "cupoSuperior", format: "money" },
                    { header: "Cupo Inferior", key: "cupoInferior", format: "money" },
                    { header: "Responsable ETV", key: "responsable" },
                    { header: "Frecuencia", key: "frecuenciaTrasladoNombre" },
                    { header: "Contacto", key: "contacto" },
                ],
            });
        } catch (error) {
            console.error("Error al exportar bóvedas transportadoras:", error);
            toast.error("Ocurrió un error al generar el Excel.");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="space-y-2 p-2">
            {/* BLOQUE 1: Encabezado de Página */}
            <div className="bg-white rounded-2xl p-3 shadow-sm hover:shadow-md border border-slate-100 border-l-8 border-l-blue-600 flex flex-col md:flex-row md:items-center md:justify-between gap-2 transition-all duration-300">
                <div className="flex items-center space-x-3">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-2 rounded-xl flex items-center justify-center shadow-inner border border-blue-200/50">
                        <FolderOpenOutlined className="text-blue-600 text-base transition-transform duration-300 hover:scale-110" />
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
                <div className="flex flex-col sm:flex-row justify-between items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                    <Input
                        placeholder="Buscar agencia por nombre o ubicación..."
                        prefix={<SearchOutlined className="text-gray-400" />}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        className="w-full sm:w-64 rounded-lg"
                        allowClear
                        size="middle"
                    />

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        <Button
                            icon={<DownloadOutlined />}
                            loading={isExporting}
                            className="border-slate-300 rounded-lg text-slate-600 font-medium hover:text-blue-600"
                            onClick={handleExportExcel}
                            size="middle"
                        >
                            Exportar
                        </Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg font-medium shadow-sm"
                            onClick={createModal}
                            size="middle"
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
                        rowKey={(record) => record.bovedaTransportadoraID}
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
                    <FormBovedaTransportadora
                        data={null}
                        onClose={modalClose}
                        onSave={handleBovedaTransportadoraCreate}
                    />
                )}
                {isModalUpdateOpen && (
                    <FormBovedaTransportadora
                        data={bovedaTransportadoraSeleccionada}
                        onClose={modalClose}
                        onSave={handleBovedaTransportadoraUpdate}
                    />
                )}
            </div>

        </div>
    );
};

export default BovedaTransportadora;