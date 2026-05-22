import React, { useEffect, useState, useRef } from "react";
import useService from "../../hooks/useService";
import { toast, ToastContainer } from "react-toastify";
import Swal from "sweetalert2";
import { ColumnType } from "antd/es/table";

import { Table, Input, Button, Space, Tooltip, Modal } from "antd";
import { SearchOutlined, PlusOutlined, DownloadOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined } from "@ant-design/icons";

import { BovedaDTO } from "../../types/boveda";
import FormBoveda from "./components/boveda/formBoveda";

const Boveda = () => {
    const [searchText, setSearchText] = useState("");
    const [isExporting, setIsExporting] = useState(false);
    const [bovedaData, setBovedaData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [bovedaSeleccionada, setBovedaSeleccionada] = useState<any | null>(null);

    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************

    ///////////  DATA DE BOVEDAS  /////////////
    useEffect(() => {
        // Función que simula la petición al backend/SP
        const cargarDataArtificial = () => {
            setIsLoading(true);
            const mockData = [
                { bovedaID: 1, agenciaID: 1, codigo: "BOV-001", responsableID: 1, responsableLiquidezID: 1, tipo: 1, limiteInferior: 100, limiteSuperior: 200, saldoOptimo: 150 },
                { bovedaID: 2, agenciaID: 2, codigo: "BOV-002", responsableID: 2, responsableLiquidezID: 2, tipo: 1, limiteInferior: 100, limiteSuperior: 200, saldoOptimo: 150 },
                { bovedaID: 3, agenciaID: 3, codigo: "BOV-003", responsableID: 3, responsableLiquidezID: 3, tipo: 1, limiteInferior: 100, limiteSuperior: 200, saldoOptimo: 150 },
                { bovedaID: 4, agenciaID: 4, codigo: "BOV-004", responsableID: 4, responsableLiquidezID: 4, tipo: 1, limiteInferior: 100, limiteSuperior: 200, saldoOptimo: 150 },
            ];
            // Simulamos un retraso de red de 1 segundo
            setTimeout(() => {
                setBovedaData(mockData);
                setIsLoading(false);
            }, 1000);
        };
        cargarDataArtificial();
    }, []);

    ///////////  MODAL CREATE  /////////////
    const createModal = () => {
        setBovedaSeleccionada(null); // Data vacía porque es registro nuevo
        setIsModalOpen(true);
    };

    ///////////  MODAL UPDATE  /////////////
    const modalUpdate = (record: any) => {
        setBovedaSeleccionada(record); // Pasamos los datos de la fila a editar
        setIsModalOpen(true);
    };

    ///////////  MODAL CERRAR  /////////////
    const modalClose = () => {
        setIsModalOpen(false);
        setBovedaSeleccionada(null);
    };

    ///////////  DATATABLE  /////////////
    const columns: ColumnType<BovedaDTO>[] = [
        {
            title: "Nombre de la Agencia",
            dataIndex: "agenciaNombre",
            key: "agenciaNombre",
            render: (text) => <span className="text-slate-600">{text}</span>,
        },
        {
            title: "Código de Bóveda",
            dataIndex: "codigo",
            key: "codigo",
            sorter: (a, b) => a.codigo.localeCompare(b.codigo),
            render: (text) => <span className="font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Responsable",
            dataIndex: "responsableNombre",
            key: "responsableNombre",
            render: (text) => <span className="text-slate-600">{text}</span>,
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
    const dataFiltrada = bovedaData.filter((item) =>
        item.agenciaID.toString().includes(searchText.toString()) ||
        item.codigo.toString().includes(searchText.toString())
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
                            Bóvedas
                        </h1>
                        <p className="text-xs md:text-sm text-slate-400 font-medium">
                            Gestión y administración de bóvedas de la cooperativa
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
                        rowKey={(record) => record.agenciaID || record.nombre}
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
                    <FormBoveda
                        data={bovedaSeleccionada}
                        onClose={modalClose}
                    />
                )}
            </div>
            <ToastContainer position="top-right" autoClose={3000} />
        </div>
    );
};

export default Boveda;