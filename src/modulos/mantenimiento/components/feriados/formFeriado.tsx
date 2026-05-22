import React, { useEffect } from "react";
import { Form, Input, Select, InputNumber, Button, Space, Row, Col, Modal, DatePicker } from "antd";
import { FeriadoAgenciaDTO, FeriadoDTO, insertFeriadoDTO } from "../../../../types/feriado";
import dayjs from "dayjs";

/////////// RECIBE DOS COMPONENTES DEL PADRE: DATA Y ONCLOSE ////////////
interface FormFeriadoProps {
    data: FeriadoDTO | null;
    onClose: () => void;
}

const FormFeriado: React.FC<FormFeriadoProps> = ({ data, onClose }) => {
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
        console.log("Valores enviados al backend:", {
            ...values,
            // agenciaID: data?.agenciaID || 0 // 0 = nuevo registro | número = actualización
        });
        onClose(); // Cierra el modal tras guardar
    };

    ///////////
    useEffect(() => {
        if (data) {
            form.setFieldsValue({
                ...data,
                // Si data.fecha es un Date nativo, dayjs(data.fecha) lo envuelve correctamente
                fecha: data.fecha ? dayjs(data.fecha) : null
            });
        } else {
            form.resetFields();
        }
    }, [data, form]);

    return (
        <Modal
            title={data ? "✏️ Editar Feriado" : "🏢 Registrar Nuevo Feriado"}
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
                            form="feriadoFormId" // ← CRUCIAL: Vincula este botón externo con el submit del formulario
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-10 px-6 font-medium shadow-sm"
                        >
                            {data ? "Actualizar Feriado" : "Guardar Feriado"}
                        </Button>
                    </Space>
                </div>
            }
        >
            <Form
                id="feriadoFormId" // ← ID único para que responda al botón del footer del Modal
                form={form}
                layout="vertical"       // Labels encima de cada campo
                onFinish={onFinish}     // Se llama cuando pasa todas las validaciones
                //requiredMark="optional" // Muestra "(Opcional)" en campos no requeridos
                className="space-y-6"
            >
                <div className="max-h-[60vh] md:max-h-[65vh] overflow-y-auto p-6 space-y-6 pr-4">
                    {/* SECCIÓN 1 — IDENTIFICACIÓN */}
                    <div className="space-y-2">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Asignación de Agencia
                            </h3>
                        </div>
                        <Row gutter={[10, 0]}>
                            <Col xs={24} md={24}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Seleccione una Agencia</span>}
                                    name="agenciaID"
                                    rules={[{ required: true, message: "Seleccione una agencia" }]}
                                >
                                    <Select placeholder="Seleccione..." className="h-10" popupClassName="rounded-lg">
                                        <Select.Option value={1}>Agencia Matriz Quito</Select.Option>
                                        <Select.Option value={2}>Agencia El Condado</Select.Option>
                                        <Select.Option value={3}>Agencia Centro Histórico</Select.Option>
                                        <Select.Option value={4}>Agencia Riobamba</Select.Option>
                                        <Select.Option value={5}>Agencia Guayaquil Sur</Select.Option>
                                    </Select>
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>
                    {/* SECCIÓN 2 — CUPOS DE EFECTIVO */}
                    <div className="space-y-2">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Fecha del Feriado
                            </h3>
                        </div>
                        <Row gutter={[10, 0]}>
                            <Col xs={24} md={24}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Fecha</span>}
                                    name="fecha"
                                    rules={[{ required: true, message: "La fecha es requerida" }]}
                                >
                                    <DatePicker
                                        placeholder="Seleccione la fecha"
                                        className="w-full rounded-lg h-10" // w-full asegura que ocupe todo el ancho de la columna
                                        format="YYYY-MM-DD" // Formato visual en el input
                                    />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>
                </div>
            </Form>
        </Modal>
    );
};

export default FormFeriado;