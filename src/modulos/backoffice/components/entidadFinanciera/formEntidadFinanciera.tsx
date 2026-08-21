import React, { useEffect } from "react";
import { Form, Input, Button, Space, Row, Col, Modal } from "antd";

import { EntidadFinancieraDTO, insertEntidadFinancieraDTO } from "../../../../types/entidadFinanciera";

/////////// RECIBE TRES COMPONENTES DEL PADRE: DATA, ONCLOSE Y ONSAVE ////////////
interface FormEntidadFinancieraProps {
    data: EntidadFinancieraDTO | null;
    onClose: () => void;
    onSave: (data: insertEntidadFinancieraDTO, id?: number) => void;
}

const FormEntidadFinanciera: React.FC<FormEntidadFinancieraProps> = ({ data, onClose, onSave }) => {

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
        onSave(values, data?.entidadFinancieraID); // Envía los datos modificados junto con el ID de la entidad
    };

    return (
        <Modal
            title={data ? "✏️ Editar Entidad Financiera" : "🏦 Registrar Nueva Entidad Financiera"}
            open={true}       // Siempre visible: si este componente existe, el modal se muestra
            onCancel={onClose} // Botón X del modal → cierra
            width={720}
            centered           // Centrado vertical en la pantalla
            styles={{ body: { padding: 0 } }} // Quitamos el padding por defecto para alinear el scroll al borde
            footer={
                <div className="flex justify-end pt-2 pb-1 px-4 border-t border-slate-100">
                    <Space size="small">
                        <Button
                            onClick={onClose}
                            className="rounded-lg border-slate-300 h-8 px-4 text-slate-500 hover:text-slate-700 font-medium text-xs"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="primary"
                            htmlType="submit"
                            form="entidadFinancieraFormId" // ← CRUCIAL: Vincula este botón externo con el submit del formulario
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-8 px-4 font-medium shadow-sm text-xs"
                        >
                            {data ? "Actualizar Entidad" : "Guardar Entidad"}
                        </Button>
                    </Space>
                </div>
            }
        >
            <Form
                id="entidadFinancieraFormId" // ← ID único para que responda al botón del footer del Modal
                form={form}
                layout="vertical"       // Labels encima de cada campo
                onFinish={onFinish}     // Se llama cuando pasa todas las validaciones
                className="space-y-3"
                size="small"
            >
                <div className="max-h-[75vh] md:max-h-[80vh] overflow-y-auto p-5 space-y-4 pr-4">

                    {/* SECCIÓN 1 — IDENTIFICACIÓN */}
                    <div className="space-y-3">
                        <p className="text-[11px] font-semibold text-slate-500">Identificación</p>
                        <Row gutter={[8, 16]}>

                            {/* Nombre de la entidad */}
                            <Col xs={24} md={16}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Nombre de la entidad</span>}
                                    name="nombre"
                                    rules={[{ required: true, message: "Por favor ingresa el nombre de la entidad" }]}
                                    className="mb-4"
                                >
                                    <Input placeholder="Ej. Banco del Pacífico" className="rounded-lg h-10 text-xs" size="small" />
                                </Form.Item>
                            </Col>
                            {/* RUC */}
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">RUC</span>}
                                    name="ruc"
                                    className="mb-4"
                                >
                                    <Input placeholder="1790000000001" maxLength={13} className="rounded-lg h-10 text-xs font-mono" size="small" />
                                </Form.Item>
                            </Col>
                            {/* Dirección */}
                            <Col xs={24} md={24}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Dirección</span>}
                                    name="direccion"
                                    className="mb-4"
                                >
                                    <Input placeholder="Dirección de la entidad" className="rounded-lg h-10 text-xs" size="small" />
                                </Form.Item>
                            </Col>
                            {/* Persona de contacto */}
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Persona de contacto</span>}
                                    name="contacto"
                                    className="mb-4"
                                >
                                    <Input placeholder="Nombres y apellidos" className="rounded-lg h-10 text-xs" size="small" />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>

                    {/* SECCIÓN 2 — CUENTAS ASOCIADAS */}
                    <div className="space-y-3">
                        <p className="text-[11px] font-semibold text-slate-500">Cuentas Asociadas</p>
                        <Row gutter={[8, 16]}>

                            {/* Cuenta corriente */}
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Cuenta corriente N°</span>}
                                    name="cuentaCorriente"
                                    className="mb-4"
                                >
                                    <Input placeholder="N° de cuenta corriente" className="rounded-lg h-10 text-xs font-mono" size="small" />
                                </Form.Item>
                            </Col>
                            {/* Cuenta de ahorros */}
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Cuenta de ahorros N°</span>}
                                    name="cuentaAhorros"
                                    className="mb-4"
                                >
                                    <Input placeholder="N° de cuenta de ahorros" className="rounded-lg h-10 text-xs font-mono" size="small" />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>
                </div>
            </Form>
        </Modal>
    );
};

export default FormEntidadFinanciera;
