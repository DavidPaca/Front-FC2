import React, { useEffect } from "react";
import { Form, Input, Select, Button, Space, Modal } from "antd";
import { EscenarioDTO, insertEscenarioDTO } from "../../../../types/escenario";

interface FormEscenarioProps {
    data: EscenarioDTO | null;
    onClose: () => void;
    onSave: (data: insertEscenarioDTO, id?: number) => void;
}

const FormEscenario: React.FC<FormEscenarioProps> = ({ data, onClose, onSave }) => {
    const [form] = Form.useForm();

    useEffect(() => {
        if (data) {
            form.setFieldsValue(data);
        } else {
            form.resetFields();
        }
    }, [data, form]);

    const onFinish = (values: any) => {
        const payload: insertEscenarioDTO = {
            nombre: values.nombre,
            descripcion: values.descripcion,
        };
        if (data) {
            payload.estado = values.estado || "V";
        }
        onSave(payload, data?.escenarioID);
    };

    return (
        <Modal
            title={data ? "✏️ Editar Escenario" : "📊 Registrar Nuevo Escenario"}
            open={true}
            onCancel={onClose}
            width={550}
            centered
            styles={{ body: { padding: 0 } }}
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
                            form="escenarioFormId"
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-10 px-6 font-medium shadow-sm"
                        >
                            {data ? "Actualizar Escenario" : "Guardar Escenario"}
                        </Button>
                    </Space>
                </div>
            }
        >
            <Form
                id="escenarioFormId"
                form={form}
                layout="vertical"
                onFinish={onFinish}
                className="space-y-6"
            >
                <div className="max-h-[60vh] overflow-y-auto p-6 space-y-4 pr-4">
                    <Form.Item
                        label={<span className="text-slate-600 font-medium">Nombre del escenario</span>}
                        name="nombre"
                        rules={[{ required: true, message: "Por favor ingresa el nombre del escenario" }]}
                    >
                        <Input placeholder="Ej. Escenario Base" className="rounded-lg h-10" />
                    </Form.Item>

                    <Form.Item
                        label={<span className="text-slate-600 font-medium">Descripción</span>}
                        name="descripcion"
                        rules={[{ required: true, message: "Por favor ingresa la descripción del escenario" }]}
                    >
                        <Input.TextArea
                            placeholder="Breve descripción del escenario"
                            autoSize={{ minRows: 2, maxRows: 4 }}
                            className="rounded-lg"
                        />
                    </Form.Item>

                    {data && (
                        <Form.Item
                            label={<span className="text-slate-600 font-medium">Estado</span>}
                            name="estado"
                            rules={[{ required: true, message: "Seleccione un estado" }]}
                        >
                            <Select
                                placeholder="Seleccione..."
                                className="h-10"
                                allowClear
                            >
                                <Select.Option value="V">Activo</Select.Option>
                                <Select.Option value="I">Inactivo</Select.Option>
                            </Select>
                        </Form.Item>
                    )}
                </div>
            </Form>
        </Modal>
    );
};

export default FormEscenario;
