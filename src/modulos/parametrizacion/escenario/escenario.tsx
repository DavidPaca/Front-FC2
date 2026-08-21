import React, { useEffect, useState } from "react";
import useService from "../../../hooks/useService";
import Swal from "sweetalert2";
import { ColumnType } from "antd/es/table";
import { Table, Input, Button, Space, Tooltip, Tag } from "antd";
import { SearchOutlined, PlusOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined, FilterOutlined } from "@ant-design/icons";
import { EscenarioDTO, insertEscenarioDTO, BucketDTO, insertBucketDTO } from "../../../types/escenario";
import { getAllEscenarios, createEscenario, updateEscenario, deleteEscenario, getAllBuckets, createBucket, updateBucket, deleteBucket, deleteBucketByEscenarioID } from "../../../services/escenarioService";
import FormEscenario from "../components/escenario/formEscenario";
import FormBucket from "../components/bucket/formBucket";

const Escenario = () => {
    const [searchText, setSearchText] = useState("");
    const [escenariosData, setEscenariosData] = useState<EscenarioDTO[]>([]);
    const [bucketsData, setBucketsData] = useState<BucketDTO[]>([]);
    const [isLoadingEscenarios, setIsLoadingEscenarios] = useState<boolean>(true);
    const [isLoadingBuckets, setIsLoadingBuckets] = useState<boolean>(true);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    const [escenarioSeleccionado, setEscenarioSeleccionado] = useState<EscenarioDTO | null>(null);
    const [bucketSeleccionado, setBucketSeleccionado] = useState<BucketDTO | null>(null);

    const [isModalEscenarioOpen, setIsModalEscenarioOpen] = useState(false);
    const [isModalEscenarioUpdateOpen, setIsModalEscenarioUpdateOpen] = useState(false);
    const [isModalBucketOpen, setIsModalBucketOpen] = useState(false);
    const [isModalBucketUpdateOpen, setIsModalBucketUpdateOpen] = useState(false);

    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************

    ///////////  DATA DE ESCENARIOS  /////////////
    const { data: dataEscenarios, isLoading: dataEscenariosLoading, execute: dataEscenariosExecute } = useService<EscenarioDTO[]>(
        getAllEscenarios,
        [],
        []
    );

    useEffect(() => {
        const cargarDataArtificial = () => {
            setIsLoadingEscenarios(true);
            // const mockData = [
            //     { escenarioID: 1, nombre: "Escenario Base", estado: "V" },
            //     { escenarioID: 2, nombre: "Escenario Proyectado", estado: "V" },
            //     { escenarioID: 3, nombre: "Escenario Histórico", estado: "I" },
            // ];
            setTimeout(() => {
                setEscenariosData(dataEscenarios ? dataEscenarios : []);
                setIsLoadingEscenarios(false);
            }, 1000);
        };

        cargarDataArtificial();
    }, [dataEscenarios]);

    ///////////  DATA DE BUCKETS  /////////////
    const { data: dataBuckets, isLoading: dataBucketsLoading, execute: dataBucketsExecute } = useService<BucketDTO[]>(
        getAllBuckets,
        [],
        []
    );

    useEffect(() => {
        const cargarBuckets = () => {
            setIsLoadingBuckets(true);
            // const mockData = [
            //     { bucketID: 1, nombre: "Bucket A", rangoInicio: 0.00, rangoFin: 1000.00, estado: "V", escenarioID: 1, escenarioNombre: "Escenario Base" },
            //     { bucketID: 2, nombre: "Bucket B", rangoInicio: 1000.01, rangoFin: 5000.00, estado: "V", escenarioID: 1, escenarioNombre: "Escenario Base" },
            //     { bucketID: 3, nombre: "Bucket C", rangoInicio: 5000.01, rangoFin: 10000.00, estado: "V", escenarioID: 1, escenarioNombre: "Escenario Base" },
            //     { bucketID: 4, nombre: "Bucket X", rangoInicio: 0.00, rangoFin: 2000.00, estado: "V", escenarioID: 2, escenarioNombre: "Escenario Proyectado" },
            //     { bucketID: 5, nombre: "Bucket Y", rangoInicio: 2000.01, rangoFin: 8000.00, estado: "V", escenarioID: 2, escenarioNombre: "Escenario Proyectado" },
            // ];
            setTimeout(() => {
                setBucketsData(dataBuckets ? dataBuckets : []);
                setIsLoadingBuckets(false);
            }, 1000);
        };
        cargarBuckets();
    }, [dataBuckets]);

    // Funciones controladoras
    ///////////  MODAL CREATE ESCENARIO  /////////////
    const createModalEscenario = () => {
        setEscenarioSeleccionado(null);
        setIsModalEscenarioOpen(true);
    };

    ///////////  MODAL UPDATE ESCENARIO  /////////////
    const modalUpdateEscenario = (record: EscenarioDTO) => {
        setEscenarioSeleccionado(record);
        setIsModalEscenarioUpdateOpen(true);
    };

    ///////////  MODAL CERRAR ESCENARIO  /////////////
    const modalCloseEscenario = () => {
        setIsModalEscenarioOpen(false);
        setIsModalEscenarioUpdateOpen(false);
        setEscenarioSeleccionado(null);
    };

    ///////////  MODAL CREATE BUCKET  /////////////
    const createModalBucket = () => {
        if (!escenarioSeleccionado) {
            Swal.fire({
                title: "Seleccione un escenario",
                text: "Debe seleccionar un escenario de la tabla superior antes de crear un bucket.",
                icon: "warning",
                confirmButtonColor: "#2563eb"
            });
            return;
        }
        setBucketSeleccionado(null);
        setIsModalBucketOpen(true);
    };

    ///////////  MODAL UPDATE BUCKET  /////////////
    const modalUpdateBucket = (record: BucketDTO) => {
        setBucketSeleccionado(record);
        setIsModalBucketUpdateOpen(true);
    };

    ///////////  MODAL CERRAR  /////////////
    const modalCloseBucket = () => {
        setIsModalBucketOpen(false);
        setIsModalBucketUpdateOpen(false);
        setBucketSeleccionado(null);
    };

    ///////////  CREAR ESCENARIO  /////////////
    const handleEscenarioCreate = async (data: insertEscenarioDTO) => {
        try {
            setIsSaving(true);
            console.log("Valores enviados al backend CREATE ESCENARIO:", data);
            await createEscenario(data);
            modalCloseEscenario();
            Swal.fire({
                title: "¡Guardado exitoso!",
                text: "El nuevo escenario ha sido registrado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                timerProgressBar: true
            });
            dataEscenariosExecute();
        } catch (error) {
            console.error("Error al crear escenario:", error);
            Swal.fire({
                title: "Error al guardar",
                text: "No se pudo registrar el escenario. Inténtalo de nuevo.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        } finally {
            setIsSaving(false);
        }
    };

    ///////////  ACTUALIZAR ESCENARIO  /////////////
    const handleEscenarioUpdate = async (data: insertEscenarioDTO) => {
        try {
            setIsSaving(true);
            await updateEscenario(data, escenarioSeleccionado!.escenarioID);
            modalCloseEscenario();
            Swal.fire({
                title: "¡Actualización exitosa!",
                text: "Los datos del escenario se han actualizado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                timerProgressBar: true
            });
            dataEscenariosExecute();
        } catch (error) {
            console.error("Error al actualizar escenario:", error);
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

    ///////////  ELIMINAR ESCENARIO  /////////////
    const handleEscenarioDelete = async (record: EscenarioDTO) => {
        Swal.fire({
            title: "¿Está seguro?",
            text: `Vas a borrar definitivamente el escenario "${record.nombre}" junto con todos sus buckets asociados. Esta acción no se puede deshacer.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
            reverseButtons: true
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    setIsLoadingEscenarios(true);
                    await deleteBucketByEscenarioID(record.escenarioID);
                    await deleteEscenario(record.escenarioID);
                    if (escenarioSeleccionado?.escenarioID === record.escenarioID) {
                        setEscenarioSeleccionado(null);
                    }
                    Swal.fire({
                        title: "¡Eliminado con éxito!",
                        text: "El registro ha sido removido del sistema.",
                        icon: "success",
                        confirmButtonColor: "#2563eb",
                        timerProgressBar: true
                    });
                    dataEscenariosExecute();
                    dataBucketsExecute();
                } catch (error) {
                    console.error("Error al eliminar escenario:", error);
                    Swal.fire({
                        title: "Error al intentar eliminar",
                        text: "No se pudo procesar la solicitud. Inténtalo más tarde.",
                        icon: "error",
                        confirmButtonColor: "#ef4444"
                    });
                } finally {
                    setIsLoadingEscenarios(false);
                }
            }
        });
    };

    ///////////  CREAR BUCKET  /////////////
    const handleBucketCreate = async (data: insertBucketDTO) => {
        try {
            setIsSaving(true);
            data.escenarioID = escenarioSeleccionado!.escenarioID;
            await createBucket(data);
            modalCloseBucket();
            Swal.fire({
                title: "¡Guardado exitoso!",
                text: "El nuevo bucket ha sido registrado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                timerProgressBar: true
            });
            dataBucketsExecute();
        } catch (error) {
            console.error("Error al crear bucket:", error);
            Swal.fire({
                title: "Error al guardar",
                text: "No se pudo registrar el bucket. Inténtalo de nuevo.",
                icon: "error",
                confirmButtonColor: "#ef4444"
            });
        } finally {
            setIsSaving(false);
        }
    };

    ///////////  ACTUALIZAR BUCKET  /////////////
    const handleBucketUpdate = async (data: insertBucketDTO) => {
        try {
            setIsSaving(true);
            await updateBucket(data, bucketSeleccionado!.bucketID);
            modalCloseBucket();
            Swal.fire({
                title: "¡Actualización exitosa!",
                text: "Los datos del bucket se han actualizado correctamente.",
                icon: "success",
                confirmButtonColor: "#2563eb",
                timerProgressBar: true
            });
            dataBucketsExecute();
        } catch (error) {
            console.error("Error al actualizar bucket:", error);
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

    ///////////  ELIMINAR BUCKET  /////////////
    const handleBucketDelete = async (record: BucketDTO) => {
        Swal.fire({
            title: "¿Está seguro?",
            text: `Vas a borrar definitivamente el bucket "${record.nombre}". Esta acción no se puede deshacer.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
            reverseButtons: true
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    setIsLoadingBuckets(true);
                    await deleteBucket(record.bucketID);
                    Swal.fire({
                        title: "¡Eliminado con éxito!",
                        text: "El registro ha sido removido del sistema.",
                        icon: "success",
                        confirmButtonColor: "#2563eb",
                        timerProgressBar: true
                    });
                    dataBucketsExecute();
                } catch (error) {
                    console.error("Error al eliminar bucket:", error);
                    Swal.fire({
                        title: "Error al intentar eliminar",
                        text: "No se pudo procesar la solicitud. Inténtalo más tarde.",
                        icon: "error",
                        confirmButtonColor: "#ef4444"
                    });
                } finally {
                    setIsLoadingBuckets(false);
                }
            }
        });
    };

    ///////////  DATATABLE ESCENARIO  /////////////
    const columnsEscenario: ColumnType<EscenarioDTO>[] = [
        {
            title: "Nombre",
            dataIndex: "nombre",
            key: "nombre",
            sorter: (a, b) => a.nombre.localeCompare(b.nombre),
            render: (text, record) => (
                <span className={`text-[10px] font-medium transition-colors ${escenarioSeleccionado?.escenarioID === record.escenarioID
                    ? "text-blue-700"
                    : "text-slate-700"
                    }`}>
                    {text}
                </span>
            ),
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
                            onClick={(e) => { e.stopPropagation(); modalUpdateEscenario(record); }}
                        />
                    </Tooltip>
                    <Tooltip title="Eliminar">
                        <Button
                            type="text"
                            icon={<DeleteOutlined className="text-red-500 hover:text-red-700 text-sm" />}
                            onClick={(e) => { e.stopPropagation(); handleEscenarioDelete(record); }}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    ///////////  DATATABLE BUCKET  /////////////
    const columnsBucket: ColumnType<BucketDTO>[] = [
        {
            title: "Nombre",
            dataIndex: "nombre",
            key: "nombre",
            sorter: (a, b) => a.nombre.localeCompare(b.nombre),
            render: (text) => <span className="text-[10px] font-medium text-slate-700">{text}</span>,
        },
        {
            title: "Desde",
            dataIndex: "rangoInicio",
            key: "rangoInicio",
            render: (value: number) => (
                <span className="text-[10px] text-slate-600 font-medium">
                    {value.toLocaleString("es-EC", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
            ),
        },
        {
            title: "Hasta",
            dataIndex: "rangoFin",
            key: "rangoFin",
            render: (value: number) => (
                <span className="text-[10px] text-slate-600 font-medium">
                    {value.toLocaleString("es-EC", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
            ),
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
                            onClick={() => modalUpdateBucket(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Eliminar">
                        <Button
                            type="text"
                            icon={<DeleteOutlined className="text-red-500 hover:text-red-700 text-sm" />}
                            onClick={() => handleBucketDelete(record)}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    ///////////  FILTRADO DE BUSCADOR  /////////////
    const escenariosFiltrados = escenariosData.filter((item) =>
        item.nombre.toLowerCase().includes(searchText.toLowerCase())
    );

    const bucketsFiltrados = bucketsData.filter((item) => {
        const matchesEscenario = escenarioSeleccionado
            ? item.escenarioID === escenarioSeleccionado.escenarioID
            : false;
        const matchesSearch = item.nombre.toLowerCase().includes(searchText.toLowerCase());
        return matchesEscenario && matchesSearch;
    });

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
                            Escenarios
                        </h1>
                        <p className="text-[10px] text-slate-400 font-medium">
                            Gestión y administración de escenarios y buckets
                        </p>
                    </div>
                </div>
            </div>

            {/* BLOQUE 2: Contenido Principal */}
            <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100 space-y-2">

                {/* BARRA DE FILTROS Y ACCIONES SUPERIORES */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                    <Input
                        placeholder="Buscar por nombre..."
                        prefix={<SearchOutlined className="text-gray-400" />}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        className="w-full sm:w-64 rounded-lg"
                        allowClear
                        size="middle"
                    />

                    <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg font-medium shadow-sm"
                            onClick={createModalEscenario}
                            size="middle"
                        >
                            Nuevo Escenario
                        </Button>
                    </div>
                </div>

                {/* TABLA 1: ESCENARIOS */}
                <div>
                    <div className="flex items-center mb-2">
                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-1.5 rounded-lg flex items-center justify-center shadow-inner border border-blue-200/50 mr-1.5">
                            <FilterOutlined className="text-blue-600 text-[10px]" />
                        </div>
                        <h3 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                            Escenarios
                        </h3>
                    </div>
                    <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                        <style>{`
                            .escenario-fila-activa,
                            .escenario-fila-activa td {
                                background-color: #dbeafe !important;
                            }
                            .escenario-fila-activa:hover,
                            .escenario-fila-activa:hover td {
                                background-color: #bfdbfe !important;
                            }
                        `}</style>
                        <Table
                            className="text-[10px]"
                            dataSource={escenariosFiltrados}
                            columns={columnsEscenario}
                            rowKey={(record) => record.escenarioID}
                            size="small"
                            loading={isLoadingEscenarios}
                            scroll={{ x: "max-content" }}
                            locale={{ emptyText: "No hay registros disponibles" }}
                            pagination={{
                                defaultPageSize: 10,
                                showSizeChanger: true,
                                pageSizeOptions: ["10", "12", "20", "50"],
                                showTotal: (total, range) => `Registros ${range[0]}-${range[1]} de ${total}`,
                            }}
                            rowClassName={(record) => `cursor-pointer transition-colors ${escenarioSeleccionado?.escenarioID === record.escenarioID
                                ? "escenario-fila-activa"
                                : "hover:bg-slate-50"
                                }`}
                            onRow={(record) => ({
                                onClick: () => {
                                    setEscenarioSeleccionado(record);
                                },
                            })}
                        />
                    </div>
                </div>

                {/* INDICADOR DE ESCENARIO SELECCIONADO */}
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all duration-300 ${escenarioSeleccionado
                    ? "bg-blue-50 border-blue-200"
                    : "bg-slate-50 border-slate-200"
                    }`}>
                    <div className={`p-1 rounded-lg ${escenarioSeleccionado ? "bg-blue-100" : "bg-slate-200"}`}>
                        <FilterOutlined className={`text-[10px] ${escenarioSeleccionado ? "text-blue-600" : "text-slate-400"}`} />
                    </div>
                    {escenarioSeleccionado ? (
                        <span className="text-[10px] font-medium text-slate-700">
                            Mostrando buckets de: <span className="text-blue-700 font-bold">{escenarioSeleccionado.nombre}</span>
                        </span>
                    ) : (
                        <span className="text-[10px] text-slate-400 italic">
                            Seleccione un escenario de la tabla superior para ver sus buckets
                        </span>
                    )}
                </div>

                {/* TABLA 2: BUCKETS */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center">
                            <div className="bg-gradient-to-br from-green-50 to-green-100 p-1.5 rounded-lg flex items-center justify-center shadow-inner border border-green-200/50 mr-1.5">
                                <FolderOpenOutlined className="text-green-600 text-[10px]" />
                            </div>
                            <h3 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                                Buckets
                            </h3>
                            {escenarioSeleccionado && (
                                <span className="ml-1.5 text-[10px] text-slate-400 font-normal normal-case">
                                    — {bucketsFiltrados.length} registro(s)
                                </span>
                            )}
                        </div>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            className="bg-green-600 hover:bg-green-700 border-none rounded-lg font-medium shadow-sm"
                            onClick={createModalBucket}
                            size="small"
                        >
                            Nuevo Bucket
                        </Button>
                    </div>
                    <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                        <Table
                            className="text-[10px]"
                            dataSource={bucketsFiltrados}
                            columns={columnsBucket}
                            rowKey={(record) => record.bucketID}
                            size="small"
                            loading={isLoadingBuckets}
                            scroll={{ x: "max-content" }}
                            locale={{ emptyText: escenarioSeleccionado ? "No hay buckets para este escenario" : "Seleccione un escenario para ver sus buckets" }}
                            pagination={{
                                defaultPageSize: 10,
                                showSizeChanger: true,
                                pageSizeOptions: ["10", "12", "20", "50"],
                                showTotal: (total, range) => `Registros ${range[0]}-${range[1]} de ${total}`,
                            }}
                        />
                    </div>
                </div>

                {/* LLAMADO DE COMPONENTE FORMESCENARIO */}
                {isModalEscenarioOpen && (
                    <FormEscenario
                        data={null}
                        onClose={modalCloseEscenario}
                        onSave={handleEscenarioCreate}
                    />
                )}
                {isModalEscenarioUpdateOpen && (
                    <FormEscenario
                        data={escenarioSeleccionado}
                        onClose={modalCloseEscenario}
                        onSave={handleEscenarioUpdate}
                    />
                )}

                {/* LLAMADO DE COMPONENTE FORMBUCKET */}
                {isModalBucketOpen && (
                    <FormBucket
                        data={null}
                        escenarioNombre={escenarioSeleccionado?.nombre || ""}
                        onClose={modalCloseBucket}
                        onSave={handleBucketCreate}
                    />
                )}
                {isModalBucketUpdateOpen && (
                    <FormBucket
                        data={bucketSeleccionado}
                        escenarioNombre={
                            escenarioSeleccionado?.nombre ||
                            bucketsData.find(b => b.bucketID === bucketSeleccionado?.bucketID)?.escenarioNombre ||
                            ""
                        }
                        onClose={modalCloseBucket}
                        onSave={handleBucketUpdate}
                    />
                )}

            </div>
        </div>
    );
};

export default Escenario;
