import React, { useEffect } from "react";
import useService from "../../../../hooks/useService";
import { Form, Input, Select, InputNumber, Button, Space, Row, Col, Modal } from "antd";

import { AgenciaDTO } from "../../../../types/agencia";
import { BovedaTransportadoraDTO, insertBovedaTransportadoraDTO } from "../../../../types/bovedaTransportadora";
import { getAllAgencias } from "../../../../services/agenciaService";
import { userInstitucionDTO } from "../../../../types/user";
import { getUserInstitucion } from "../../../../services/userService";
import { FrecuenciaTraslado } from "../../../../types/frecuenciaTraslado";
import { getAllFrecuenciaTraslado } from "../../../../services/frecuenciaTraslado";
import { transportadora } from "../../../../types/transportadoras";
import { getAllTransportadora } from "../../../../services/transportadoraService";

/////////// RECIBE DOS COMPONENTES DEL PADRE: DATA Y ONCLOSE ////////////
interface FormBovedaTransportadoraProps {
    data: BovedaTransportadoraDTO | null;
    onClose: () => void;
    onSave: (data: insertBovedaTransportadoraDTO, id?: number) => void;
}

const FormBovedaTransportadora: React.FC<FormBovedaTransportadoraProps> = ({ data, onClose, onSave }) => {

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

    ///////////  DATA FRECUENCIA TRASLADO  /////////////
    const { data: dataFrecuenciaTraslado, isLoading: dataFrecuenciaTrasladoLoading, execute: dataFrecuenciaTrasladoExecute } = useService<FrecuenciaTraslado[]>(
        getAllFrecuenciaTraslado,
        [],
        []
    );
    useEffect(() => {
        dataFrecuenciaTrasladoExecute();
    }, []);
    // console.log("DATA FRECUENCIA TRASLADO: ", dataFrecuenciaTraslado);

    ///////////  DATA TRANSPORTADORAS  /////////////
    const { data: dataTransportadora, isLoading: dataTransportadoraLoading, execute: dataTransportadoraExecute } = useService<transportadora[]>(
        getAllTransportadora,
        [],
        []
    );
    useEffect(() => {
        dataTransportadoraExecute();
    }, []);
    // console.log("DATA TRANSPORTADORAS DATA DATA DE DATATABLE BOVEDA TRANSPORTADORAS: ", dataTransportadora);

    /////////// PERMITE CONTROLARLO DESDE EL CODIGO (LIMPIAR, CARGAR DATOS, ETC.) ///////////
    const [form] = Form.useForm();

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
        // console.log("Valores enviados al backend:", {
        //     ...values,
        //     agenciaID: data?.agenciaID || 0 // 0 = nuevo registro | número = actualización
        // });
        // onClose(); // Cierra el modal tras guardar
        const insertBovedaTransportadoraDTO: insertBovedaTransportadoraDTO = {
            ...values,
        };
        onSave(values, data?.bovedaTransportadoraID); // Envía los datos modificados junto con el ID de la agencia
    };

    return (
        <Modal
            title={data ? "✏️ Editar BovedaTransportadora" : "🏢 Registrar Nueva BovedaTransportadora"}
            open={true}       // Siempre visible: si este componente existe, el modal se muestra
            onCancel={onClose} // Botón X del modal → cierra
            width={900}        // ← AMPLIADO para distribuir campos horizontalmente
            centered           // Centrado vertical en la pantalla (por defecto)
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
                            form="bovedaTransportadoraFormId" // ← CRUCIAL: Vincula este botón externo con el submit del formulario
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-10 px-6 font-medium shadow-sm"
                        >
                            {data ? "Actualizar BovedaTransportadora" : "Guardar BovedaTransportadora"}
                        </Button>
                    </Space>
                </div>
            }
        >
            <Form
                id="bovedaTransportadoraFormId" // ← ID único para que responda al botón del footer del Modal
                form={form}
                layout="vertical"       // Labels encima de cada campo
                onFinish={onFinish}     // Se llama cuando pasa todas las validaciones
                //requiredMark="optional" // Muestra "(Opcional)" en campos no requeridos
                className="space-y-6"
            >
                <div className="max-h-[75vh] md:max-h-[82vh] overflow-y-auto p-6 space-y-6 pr-4">
                    {/* SECCIÓN 1 — IDENTIFICACIÓN */}
                    <div className="space-y-3">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Identificación
                            </h3>
                        </div>
                        <Row gutter={[10, 16]}>
                            <Col xs={24} md={14}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Seleccione una Agencia</span>}
                                    name="agenciaID"
                                    rules={[{ required: true, message: "Seleccione una agencia" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' } } }}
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
                            <Col xs={24} md={5}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Código de Bóveda</span>}
                                    name="codigo"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Input placeholder="Ej. BOV-001" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                            <Col xs={24} md={5}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Estado</span>}
                                    name="estado"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' } } }}
                                    >
                                        <Select.Option value="V">Activa</Select.Option>
                                        <Select.Option value="I">Inactiva</Select.Option>
                                    </Select>
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>

                    {/* SECCIÓN 2 — CUPOS DE TRASLADOS AUTORIZADOS */}
                    <div className="space-y-3">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Cupos de Traslado Autorizado
                            </h3>
                        </div>

                        <Row gutter={[10, 16]}>
                            <Col xs={24} sm={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Cupo Superior</span>}
                                    name="cupoSuperior"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <InputNumber
                                        placeholder="$ 0.00"
                                        className="w-full rounded-lg h-10 flex items-center"
                                        min={0}
                                    />
                                </Form.Item>
                            </Col>
                            <Col xs={24} sm={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Cupo Inferior</span>}
                                    name="cupoInferior"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <InputNumber
                                        placeholder="$ 0.00"
                                        className="w-full rounded-lg h-10 flex items-center"
                                        min={0}
                                    />
                                </Form.Item>
                            </Col>
                            <Col xs={24} sm={24}>
                                {/* Aqui debe ir la barra de rango de Cupo Superior, Cupo inferior, rango autorizado que va en la mitad de la barra */}
                            </Col>
                        </Row>
                    </div>

                    {/* SECCIÓN 3 — RESPONSABLES ETV */}
                    <div className="space-y-3">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Responsables ETV
                            </h3>
                        </div>
                        <Row gutter={[10, 16]}>
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Responsable Institucional</span>}
                                    name="responsableID"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' } } }}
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
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Persona a cargo ETV</span>}
                                    name="transportadoraID"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' } } }}
                                        loading={dataTransportadoraLoading}
                                        disabled={dataTransportadoraLoading}
                                        allowClear
                                    >
                                        {dataTransportadora
                                            ?.map((transportadora: transportadora) => (
                                                <Select.Option key={transportadora.transportadoraID} value={transportadora.transportadoraID}>
                                                    {transportadora.nombre}
                                                </Select.Option>
                                            ))
                                        }
                                    </Select>
                                </Form.Item>
                            </Col>
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Número de Contacto</span>}
                                    name="contacto"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Input
                                        placeholder="Ej. 09X XXX XXXX"
                                        className="rounded-lg h-10"
                                    />
                                </Form.Item>
                            </Col>
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Frecuencia de traslado</span>}
                                    name="frecuenciaTrasladadoID"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' } } }}
                                        loading={dataFrecuenciaTrasladoLoading}
                                        disabled={dataFrecuenciaTrasladoLoading}
                                        allowClear
                                    >
                                        {dataFrecuenciaTraslado
                                            ?.map((ft: FrecuenciaTraslado) => (
                                                <Select.Option key={ft.frecuenciaTrasladoID} value={ft.frecuenciaTrasladoID}>
                                                    {ft.nombre}
                                                </Select.Option>
                                            ))
                                        }
                                    </Select>
                                </Form.Item>
                            </Col>
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Placa</span>}
                                    name="placa"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Input placeholder="Ej. 12345678" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>
                </div>
            </Form>
        </Modal>
    );
};

export default FormBovedaTransportadora;   