import React, { useEffect } from "react";
import { Form, Input, Select, InputNumber, Button, Space, Row, Col, Modal, Alert } from "antd";

import { BovedaDTO, insertBovedaDTO } from "../../../../types/boveda";
import { AgenciaDTO } from "../../../../types/agencia";
import { getAllAgencias } from "../../../../services/agenciaService";
import useService from "../../../../hooks/useService";
import { userInstitucionDTO } from "../../../../types/user";
import { getUserInstitucion } from "../../../../services/userService";

/////////// RECIBE DOS COMPONENTES DEL PADRE: DATA Y ONCLOSE ////////////
interface FormBovedaProps {
    data: BovedaDTO | null;
    onClose: () => void;
    onSave: (data: insertBovedaDTO, id?: number) => void;
}

const FormBoveda: React.FC<FormBovedaProps> = ({ data, onClose, onSave }) => {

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
        dataAgenciasExecute();
    }, []);
    // console.log("DATA AGENCIAS DATA DATA DE DATATABLE BOVEDAS: ", dataAgencias);

    ///////////  DATA USUARIOS  /////////////
    const { data: dataUser, isLoading: dataUserLoading, execute: dataUserExecute } = useService<userInstitucionDTO[]>(
        getUserInstitucion,
        [],
        []
    );
    useEffect(() => {
        dataUserExecute();
    }, []);
    // console.log("DATA USUARIOS DATA DATA DE DATATABLE BOVEDAS: ", dataUser);

    /////////// PERMITE CONTROLARLO DESDE EL CODIGO (LIMPIAR, CARGAR DATOS, ETC.) ///////////
    const [form] = Form.useForm();
    /////////// ESCUCHA EN TIEMPO REAL LOS CAMPOS NUMERICOS DEL FORMULARIO ////////////
    const limiteSuperior = Form.useWatch("limiteSuperior", form) || 0;
    const saldoOptimo = Form.useWatch("saldoOptimo", form) || 0;
    const limiteInferior = Form.useWatch("limiteInferior", form) || 0;

    /////////// CARGA DATOS CUANDO SE ABRE EN MODO EDITAR (SE EJECUTA CADA VEZ QUE CAMBIA "DATA") ////////////
    useEffect(() => {
        if (data) {
            form.setFieldsValue(data);   // Modo edición: pre-carga los campos con los datos de la fila
        } else {
            form.resetFields();   // Modo creación: asegura que el formulario esté limpio
        }
    }, [data, form]);

    /////////// SUBMIT, SE EJECUTA CUANDO EL FORMULARIO ES VALIDO Y EL USUARIO PRESIONA GUARDAR ////////////
    const onFinish = (values: any) => {
        const insertBovedaDTO: insertBovedaDTO = {
            ...values,
        };
        onSave(values, data?.bovedaID); // Envía los datos modificados junto con el ID de la agencia
    };

    /////////// LOGICA DE COLORES Y TRAMOS DE BARRA ////////////
    const formatoMoneda = (valor: number) => {
        return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(valor);
    };

    /////////// VERIFICAR SI TODOS LOS CAMPOS ESTÁN VACIOS O EN CERO PARA NO PINTAR NADA ////////////
    const tieneValores = limiteSuperior > 0 || saldoOptimo > 0 || limiteInferior > 0;

    /////////// EL LÍMITE SUPERIOR DEFINIR EL ANCHO TOTAL (100%) DE LA BARRA DE RANGO ////////////
    const maxBarra = limiteSuperior > 0 ? limiteSuperior : 1;

    /////////// PROPORCIONES INDIVIDUALES RESPECTO AL CUPO SUPERIOR ////////////
    const porcOptimo = tieneValores ? Math.min((saldoOptimo / maxBarra) * 100, 100) : 0;
    const porcInferior = tieneValores ? Math.min((limiteInferior / maxBarra) * 100, 100) : 0;

    /////////// EL TRAMO ROSADO EMPIEZA DONDE TERMINA EL ÓPTIMO (VERDE) Y SE EXTIENE HASTA EL VALOR DEL CUPO INFERIOR ////////////
    // Si el cupo inferior es menor o igual al óptimo, el ancho del rosado será 0%
    const anchoRosado = porcInferior > porcOptimo ? (porcInferior - porcOptimo) : 0;

    // Determinar si estamos en modo edición (cuando viene data)
    const isEditMode = !!data;

    return (
        <Modal
            title={data ? "✏️ Editar Bóveda" : "🏢 Registrar Nueva Bóveda"}
            open={true}       // Siempre visible: si este componente existe, el modal se muestra
            onCancel={onClose} // Botón X del modal → cierra
            width={900}        // ← AMPLIADO para distribuir campos horizontalmente
            centered           // Centrado vertical en la pantalla
            styles={{ body: { padding: 0 } }} // Quitamos el padding por defecto para alinear el scroll al borde
            footer={
                <div className="flex justify-end pt-4 pb-2 px-6 border-t border-slate-100">
                    <Space size="middle">
                        <Button
                            onClick={onClose}
                            className="rounded-lg border-slate-300 h-10 px-5 text-slate-500 hover:text-slate-700 font-medium"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="primary"
                            htmlType="submit"
                            form="bovedaFormId" // ← CRUCIAL: Vincula este botón externo con el submit del formulario
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-10 px-6 font-medium shadow-sm"
                        >
                            {data ? "Actualizar Bóveda" : "Guardar Bóveda"}
                        </Button>
                    </Space>
                </div>
            }
        >
            <Form
                id="bovedaFormId" // ← ID único para que responda al botón del footer del Modal
                form={form}
                layout="vertical"       // Labels encima de cada campo
                onFinish={onFinish}     // Se llama cuando pasa todas las validaciones
                className="space-y-6"
            >
                <div className="max-h-[60vh] md:max-h-[65vh] overflow-y-auto p-6 space-y-4 pr-4">

                    {/* SECCIÓN 1 — IDENTIFICACIÓN */}
                    <div className="space-y-2">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Identificación
                            </h3>
                        </div>

                        <Row gutter={[10, 0]}>
                            <Col xs={24} md={16}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Seleccione una Agencia</span>}
                                    name="agenciaID"
                                    rules={[{ required: true, message: "Seleccione una agencia" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' }}}}
                                        loading={dataAgenciasLoading}
                                        disabled={dataAgenciasLoading}
                                        allowClear
                                    >
                                        {
                                            dataAgencias
                                                ?.map((agencia: AgenciaDTO) => (
                                                    <Select.Option key={agencia.agenciaID} value={agencia.agenciaID}>
                                                        {agencia.nombre}
                                                    </Select.Option>
                                                ))
                                        }
                                    </Select>
                                </Form.Item>
                            </Col>

                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Código de Bóveda</span>}
                                    name="codigo"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Input placeholder="Ej. BOV-001" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>

                    {/* SECCIÓN 2 — CUPOS DE EFECTIVO */}
                    <div className="space-y-2">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Cupos de Efectivo
                            </h3>
                        </div>
                        {/* INFORMATIVO EN MODO EDITAR */}
                        {isEditMode && (
                            <Alert
                                message={
                                    <span className="text-xs font-medium text-blue-800">
                                        Si quiere modificar los valores numéricos, debe realizarlo en el menú llamado <strong>Cupos</strong>.
                                    </span>
                                }
                                type="info"
                                showIcon
                                className="rounded-lg border-blue-100 bg-blue-50"
                            />
                        )}
                        <Row gutter={[10, 0]}>
                            <Col xs={24} sm={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Cupo Superior</span>}
                                    name="limiteSuperior"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <InputNumber
                                        placeholder="$ 0.00"
                                        className="w-full rounded-lg h-10 flex items-center"
                                        min={0}
                                        disabled={isEditMode}
                                    />
                                </Form.Item>
                            </Col>

                            <Col xs={24} sm={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Saldo Óptimo</span>}
                                    name="saldoOptimo"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <InputNumber
                                        placeholder="$ 0.00"
                                        className="w-full rounded-lg h-10 flex items-center"
                                        min={0}
                                        disabled={isEditMode}
                                    />
                                </Form.Item>
                            </Col>

                            <Col xs={24} sm={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Cupo Inferior</span>}
                                    name="limiteInferior"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <InputNumber
                                        placeholder="$ 0.00"
                                        className="w-full rounded-lg h-10 flex items-center"
                                        min={0}
                                        disabled={isEditMode}
                                    />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>

                    {/* SECCIÓN 3 — RESPONSABLES*/}
                    <div className="space-y-2">
                        <div className="border-b border-slate-100 pb-0">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Responsables
                            </h3>
                        </div>

                        <Row gutter={[10, 0]}>
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Responsable</span>}
                                    name="responsableID"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' }}}}
                                        loading={dataUserLoading}
                                        disabled={dataUserLoading}
                                        allowClear
                                    >
                                        {dataUser
                                            ?.map((usuario: userInstitucionDTO) => (
                                                <Select.Option key={usuario.usuarioID} value={usuario.usuarioID}>
                                                    {usuario.nombreUsuario}
                                                </Select.Option>
                                            ))
                                        }
                                    </Select>
                                </Form.Item>
                            </Col>

                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Responsable Liquidez</span>}
                                    name="responsableLiquidezID"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' }}}}
                                        loading={dataUserLoading}
                                        disabled={dataUserLoading}
                                        allowClear
                                    >
                                        {dataUser
                                            ?.map((usuario: userInstitucionDTO) => (
                                                <Select.Option key={usuario.usuarioID} value={usuario.usuarioID}>
                                                    {usuario.nombreUsuario}
                                                </Select.Option>
                                            ))
                                        }
                                    </Select>
                                </Form.Item>
                            </Col>

                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Teléfono de Contacto</span>}
                                    name="contacto"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Input placeholder="Ej. 09X XXX XXXX" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>

                    {/* 📊 SECCIÓN — VISTA DE CUPOS (TEXTOS ESTÁTICOS / COLORES DINÁMICOS) */}
                    <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 mt-4">
                        <div className="flex items-center gap-2 mb-4">
                            <span className="text-lg">📊</span>
                            <div>
                                <h4 className="text-sm font-semibold text-slate-700 m-0">Vista de Cupos</h4>
                                <p className="text-xs text-slate-400 m-0">Representación del rango de efectivo</p>
                            </div>
                        </div>

                        {/* 📌 Nombres de referencia de la barra — TOTALMENTE ESTÁTICOS */}
                        <div className="grid grid-cols-3 text-xs text-slate-500 font-medium mb-1 select-none">
                            <span className="text-left">Cupo inferior</span>
                            <span className="text-center">Nivel óptimo</span>
                            <span className="text-right">Cupo superior</span>
                        </div>

                        {/* 🕹️ Barra contenedora con tramos de color móviles */}
                        <div className="relative w-full h-4 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                            {tieneValores && (
                                <>
                                    {/* 🟢 Tramo Verde: Crece desde el inicio hasta el porcentaje del Nivel Óptimo */}
                                    <div
                                        className="absolute top-0 bottom-0 left-0 bg-emerald-500 transition-all duration-300 ease-out"
                                        style={{ width: `${porcOptimo}%` }}
                                    />

                                    {/* 📍 Línea indicadora del Nivel Óptimo */}
                                    <div
                                        className="absolute top-0 bottom-0 w-0.5 bg-emerald-700 z-10 transition-all duration-300 ease-out"
                                        style={{ left: `${porcOptimo}%` }}
                                    />

                                    {/* 🌸 Tramo Rosado: Inicia justo después del óptimo y cubre hasta alcanzar el porcentaje del Cupo Inferior */}
                                    <div
                                        className="absolute top-0 bottom-0 bg-rose-200 transition-all duration-300 ease-out"
                                        style={{
                                            left: `${porcOptimo}%`,
                                            width: `${anchoRosado}%`
                                        }}
                                    />
                                </>
                            )}
                        </div>

                        {/* 📌 Valores monetarios dinámicos — TOTALMENTE ESTÁTICOS EN SU POSICIÓN */}
                        <div className="grid grid-cols-3 text-xs text-slate-600 font-semibold mt-1">
                            <span className="text-left">{formatoMoneda(limiteInferior)}</span>
                            <span className="text-center">{formatoMoneda(saldoOptimo)}</span>
                            <span className="text-right">{formatoMoneda(limiteSuperior)}</span>
                        </div>
                    </div>
                </div>
            </Form>
        </Modal>
    );
};

export default FormBoveda;