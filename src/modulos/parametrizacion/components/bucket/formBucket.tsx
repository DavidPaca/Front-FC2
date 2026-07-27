import React, { useEffect } from "react";
import { Form, Input, InputNumber, Select, Button, Space, Modal } from "antd";
import { BucketDTO, insertBucketDTO } from "../../../../types/escenario";

interface FormBucketProps {
    data: BucketDTO | null;
    escenarioNombre: string;
    onClose: () => void;
    onSave: (data: insertBucketDTO, id?: number) => void;
}

const FormBucket: React.FC<FormBucketProps> = ({ data, escenarioNombre, onClose, onSave }) => {
    const [form] = Form.useForm();

    useEffect(() => {
        if (data) {
            form.setFieldsValue(data);
        } else {
            form.resetFields();
        }
    }, [data, form]);

    const onFinish = (values: any) => {
        const payload: insertBucketDTO = {
            nombre: values.nombre,
            rangoInicio: values.rangoInicio,
            rangoFin: values.rangoFin,
            estado: values.estado || "V",
            escenarioID: data?.escenarioID || values.escenarioID,
        };
        onSave(payload, data?.bucketID);
    };

    return (
        <Modal
            title={data ? "✏️ Editar Bucket" : "📦 Registrar Nuevo Bucket"}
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
                            form="bucketFormId"
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-10 px-6 font-medium shadow-sm"
                        >
                            {data ? "Actualizar Bucket" : "Guardar Bucket"}
                        </Button>
                    </Space>
                </div>
            }
        >
            <Form
                id="bucketFormId"
                form={form}
                layout="vertical"
                onFinish={onFinish}
                className="space-y-6"
            >
                <div className="max-h-[60vh] overflow-y-auto p-6 space-y-4 pr-4">
                    <Form.Item
                        label={<span className="text-slate-600 font-medium">Escenario</span>}
                    >
                        <Input
                            value={escenarioNombre}
                            disabled
                            className="rounded-lg h-10 bg-slate-50 text-slate-500"
                        />
                    </Form.Item>

                    <Form.Item
                        label={<span className="text-slate-600 font-medium">Nombre del bucket</span>}
                        name="nombre"
                        rules={[{ required: true, message: "Por favor ingresa el nombre del bucket" }]}
                    >
                        <Input placeholder="Ej. Bucket A" className="rounded-lg h-10" />
                    </Form.Item>

                    <Space size="middle" className="w-full" style={{ display: 'flex' }}>
                        <Form.Item
                            label={<span className="text-slate-600 font-medium">Rango Inicio</span>}
                            name="rangoInicio"
                            rules={[{ required: true, message: "Requerido" }]}
                            className="flex-1"
                        >
                            <InputNumber
                                placeholder="0.00"
                                className="w-full rounded-lg h-10 flex items-center"
                                min={0}
                                step={0.01}
                                precision={2}
                            />
                        </Form.Item>

                        <Form.Item
                            label={<span className="text-slate-600 font-medium">Rango Fin</span>}
                            name="rangoFin"
                            rules={[{ required: true, message: "Requerido" }]}
                            className="flex-1"
                        >
                            <InputNumber
                                placeholder="0.00"
                                className="w-full rounded-lg h-10 flex items-center"
                                min={0}
                                step={0.01}
                                precision={2}
                            />
                        </Form.Item>
                    </Space>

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
                </div>
            </Form>
        </Modal>
    );
};

export default FormBucket;
