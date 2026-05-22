import React, { useEffect, useState, useRef } from "react";
import useService from "../../hooks/useService";
import { toast, ToastContainer } from "react-toastify";
import Swal from "sweetalert2";
import { ColumnType } from "antd/es/table";

import { Table, Input, Button, Space, Tooltip, Modal } from "antd";
import { SearchOutlined, PlusOutlined, DownloadOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined } from "@ant-design/icons";

import { FeriadoAgenciaDTO, FeriadoDTO, insertFeriadoDTO } from "../../types/feriado";
import FormFeriado from "./components/feriados/formFeriado";

const Feriado = () => {
    const [searchText, setSearchText] = useState("");
    const [isExporting, setIsExporting] = useState(false);
    const [feriadosData, setFeriadosData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [feriadoSeleccionado, setFeriadoSeleccionado] = useState<any | null>(null);

    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************

    ///////////  DATA DE FERIADOS  /////////////
    useEffect(() => {
        // Función que simula la petición al backend/SP
        const cargarDataArtificial = () => {
            setIsLoading(true);
            const mockData = [
                { fechaID: 1, fecha: new Date(), descripcion: "Feriado 1", esNacional: true, estado: "Activo" },
                { fechaID: 2, fecha: new Date(), descripcion: "Feriado 2", esNacional: true, estado: "Activo" },
                { fechaID: 3, fecha: new Date(), descripcion: "Feriado 3", esNacional: true, estado: "Activo" },
                { fechaID: 4, fecha: new Date(), descripcion: "Feriado 4", esNacional: true, estado: "Activo" },
            ];
            // Simulamos un retraso de red de 1 segundo
            setTimeout(() => {
                setFeriadosData(mockData);
                setIsLoading(false);
            }, 1000);
        };

        cargarDataArtificial();
    }, []);

    ///////////  MODAL CREATE  /////////////
    const createModal = () => {
        setFeriadoSeleccionado(null); // Data vacía porque es registro nuevo
        setIsModalOpen(true);
    };

    ///////////  MODAL UPDATE  /////////////
    const modalUpdate = (record: any) => {
        setFeriadoSeleccionado(record); // Pasamos los datos de la fila a editar
        setIsModalOpen(true);
    };

    ///////////  MODAL CERRAR  /////////////
    const modalClose = () => {
        setIsModalOpen(false);
        setFeriadoSeleccionado(null);
    };

    ///////////  DATATABLE  /////////////
    const columns: ColumnType<FeriadoDTO>[] = [
        {
            title: "Fecha",
            dataIndex: "fecha",
            key: "fecha",
            render: (text) => {
                // Validamos si es una instancia de Date para evitar errores visuales
                const fechaTexto = text instanceof Date ? text.toLocaleDateString("es-EC") : text;
                return <span className="font-medium text-slate-700">{fechaTexto}</span>;
            },
        },
        {
            title: "Descripción",
            dataIndex: "descripcion",
            key: "descripcion",
            render: (text) => <span className="text-slate-600">{text}</span>,
        },
        {
            title: "Estado",
            dataIndex: "estado",
            key: "estado",
            render: (text) => <span className="font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Acciones",
            key: "acciones",
            className: "text-center",
            width: 120,
            render: (_, record) => (
                <Space size="middle" className="justify-center">
                    <Tooltip title="Editar">
                        <Button
                            type="text"
                            icon={<EditOutlined className="text-blue-600 hover:text-blue-800 text-base" />}
                            onClick={() => modalUpdate(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Eliminar">
                        <Button
                            type="text"
                            icon={<DeleteOutlined className="text-red-500 hover:text-red-700 text-base" />}
                            onClick={() => {
                                // handleDeleteAgencia(record);
                                console.log("Eliminar Agencia: ", record);
                            }}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    ///////////  FILTRADO DE BUSCADOR  /////////////
    const dataFiltrada = feriadosData.filter((item) =>
        item.descripcion.toString().includes(searchText.toString())
    );

    return (
        <div className="space-y-4 p-2">
            {/* BLOQUE 1: Encabezado de Página */}
            <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md border border-slate-100 border-l-8 border-l-blue-600 flex flex-col md:flex-row md:items-center md:justify-between gap-4 transition-all duration-300">
                <div className="flex items-center space-x-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3.5 rounded-xl flex items-center justify-center shadow-inner border border-blue-200/50">
                        <FolderOpenOutlined className="text-blue-600 text-2xl transition-transform duration-300 hover:scale-110" />
                    </div>
                    <div className="space-y-0.5">
                        <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-none">
                            Feriados
                        </h1>
                        <p className="text-xs md:text-sm text-slate-400 font-medium">
                            Gestión y administración de feriados de la cooperativa
                        </p>
                    </div>
                </div>
            </div>

            {/* BLOQUE 2: Contenido Principal (Barra de Herramientas + Tabla de Antd) */}
            <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100 space-y-4">
                {/* BARRA DE FILTROS Y ACCIONES SUPERIORES */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <Input
                        placeholder="Buscar agencia por nombre o ubicación..."
                        prefix={<SearchOutlined className="text-gray-400" />}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        className="w-full sm:w-80 rounded-lg"
                        allowClear
                    />

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        <Button
                            icon={<DownloadOutlined />}
                            loading={isExporting}
                            className="border-slate-300 rounded-lg text-slate-600 font-medium hover:text-blue-600"
                            onClick={() =>
                                console.log("Exportando...")}
                        >
                            Exportar
                        </Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg font-medium shadow-sm"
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
                        rowKey={(record) => record.fechaID || record.descripcion}
                        size="middle"
                        loading={isLoading}
                        scroll={{ x: "max-content" }}
                        locale={{ emptyText: "No hay registros disponibles" }}
                        pagination={{
                            defaultPageSize: 12,
                            showSizeChanger: true,
                            pageSizeOptions: ["10", "12", "20", "50"],
                            showTotal: (total, range) => `Registros ${range[0]}-${range[1]} de ${total}`,
                        }}
                    />
                </div>

                {/* LLAMADO DE COMPONENTE FORMAGENCIA */}
                {isModalOpen && (
                    <FormFeriado
                        data={feriadoSeleccionado}
                        onClose={modalClose}
                    />
                )}
            </div>
            <ToastContainer position="top-right" autoClose={3000} />
        </div>
    );
};

export default Feriado;