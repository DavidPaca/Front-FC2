import React, { useEffect } from "react";
import { Form, Input, Select, InputNumber, Button, Space, Row, Col, Modal, DatePicker, Switch } from "antd";
import { FeriadoAgenciaDTO, FeriadoDTO, insertFeriadoDTO } from "../../../../types/feriado";
import { AgenciaFeriadoDTO, AgenciaPorFeriadoResponseDTO, FeriadoAgrupadoResponseDTO } from "../../../../types/agenciaFeriado";
import { AgenciaDTO } from "../../../../types/agencia";
import { getAllAgencias } from "../../../../services/agenciaService";
import useService from "../../../../hooks/useService";
import dayjs from "dayjs";

/////////// RECIBE DOS COMPONENTES DEL PADRE: DATA Y ONCLOSE ////////////
interface FormFeriadoProps {
    data: FeriadoAgrupadoResponseDTO | null;
    onClose: () => void;
    onSave: (data: insertFeriadoDTO, id?: number) => void;
}

const FormFeriado: React.FC<FormFeriadoProps> = ({ data, onClose, onSave }) => {
    console.log("DATA FERIADO SA EN EL FORM: ", data);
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

    /////////// PERMITE CONTROLARLO DESDE EL CODIGO (LIMPIAR, CARGAR DATOS, ETC.) ///////////
    const [form] = Form.useForm();

    /////////// CARGA DATOS CUANDO SE ABRE EN MODO EDITAR (SE EJECUTA CADA VEZ QUE CAMBIA "DATA") ////////////
    // useEffect(() => {
    //     console.log("HHH:", data);
    //     if (data) {
    //         form.setFieldsValue(data);   // Modo edición: pre-carga los campos con los datos de la fila
    //     } else {
    //         form.resetFields();   // Modo creación: asegura que el formulario esté limpio
    //     }
    // }, [data, form]);

    /////////// 
    useEffect(() => {
        console.log("HHH dejame ver la DATA:", data);
        if (data) {
            form.setFieldsValue({
                fecha: data.fecha ? dayjs(data.fecha) : null,
                descripcion: data.descripcion,
                esNacional: data.esNacional === 1,
                // 🚀 Ahora sí: data.agencias existe tanto en la interfaz como en tu JSON real
                feriadoAgencia: data.agencias
                    ? data.agencias.map((ag) => ag.agenciaID) // Ya no necesitas poner (ag: any)
                    : []
            });
        } else {
            form.resetFields();  // Modo creación: asegura que el formulario esté limpio
            // Por defecto iniciará desmarcado (0)
            form.setFieldsValue({ esNacional: false });
        }
    }, [data, form]);


    /////////// SUBMIT, SE EJECUTA CUANDO EL FORMULARIO ES VALIDO Y EL USUARIO PRESIONA GUARDAR ////////////
    const onFinish = (values: any) => {
        // console.log("Valores enviados al backend DATA DATAAA:", {
        //     ...values,
        //     // agenciaID: data?.agenciaID || 0 // 0 = nuevo registro | número = actualización
        // });
        // const insertFeriadoDTO: insertFeriadoDTO = {
        //     ...values,
        // };
        // onSave(values, data?.fechaID); // Cierra el modal tras guardar
        // Construimos el objeto respetando de forma estricta tu interface 'insertFeriadoDTO'
        const payloadForm: insertFeriadoDTO = {
            fecha: values.fecha ? values.fecha.toDate() : new Date(),
            descripcion: values.descripcion,
            // Convertimos el booleano del Switch de vuelta a number (1 o 0)
            esNacional: values.esNacional ? 1 : 0,
            // Pasamos el array de agencias seleccionado en el formato esperado
            feriadoAgencia: values.feriadoAgencia || [],
            estado: values.estado || "V"
        };

        // console.log("Valores estructurados según insertFeriadoDTO:", payloadForm);
        onSave(payloadForm, data?.feriadoID);
    };

    return (
        <Modal
            title={data ? "✏️ Editar Feriado" : "🏢 Registrar Nuevo Feriado"}
            open={true}
            onCancel={onClose}
            width={900}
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
                            form="feriadoFormId"
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-10 px-6 font-medium shadow-sm"
                        >
                            {data ? "Actualizar Feriado" : "Guardar Feriado"}
                        </Button>
                    </Space>
                </div>
            }
        >
            <Form
                id="feriadoFormId"
                form={form}
                layout="vertical"
                onFinish={onFinish}
                className="space-y-6"
            >
                <div className="max-h-[60vh] md:max-h-[65vh] overflow-y-auto p-6 space-y-6 pr-4">

                    {/* SECCIÓN 1 — DATOS GENERALES DEL FERIADO */}
                    <div className="space-y-2">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Información del Feriado
                            </h3>
                        </div>
                        <Row gutter={[16, 0]}>
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Fecha</span>}
                                    name="fecha"
                                    rules={[{ required: true, message: "La fecha es requerida" }]}
                                >
                                    <DatePicker
                                        placeholder="Seleccione la fecha"
                                        className="w-full rounded-lg h-10"
                                        format="YYYY-MM-DD"
                                        disabled={!!data}
                                    />
                                </Form.Item>
                            </Col>
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">¿Es Nacional?</span>}
                                    name="esNacional"
                                    valuePropName="checked"
                                >
                                    <Switch checkedChildren="Sí" unCheckedChildren="No" className="mt-2" />
                                </Form.Item>
                            </Col>

                            {/* 🚀 NUEVO: Campo de Descripción requerido por el Backend */}
                            <Col xs={24}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Descripción / Nombre del Feriado</span>}
                                    name="descripcion"
                                    rules={[{ required: true, message: "La descripción es requerida" }]}
                                >
                                    <Input
                                        placeholder="Ej. Año Nuevo, Batalla de Pichincha..."
                                        className="rounded-lg h-10"
                                    />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>

                    {/* SECCIÓN 2 — ASIGNACIÓN */}
                    <div className="space-y-2">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Alcance y Agencias
                            </h3>
                        </div>
                        <Row gutter={[16, 0]}>
                            <Col xs={24}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Seleccione las Agencias Afectadas</span>}
                                    name="feriadoAgencia" // 💡 Coincide con data.feriadoAgencia del componente padre
                                    rules={[{ required: true, message: "Seleccione al menos una agencia" }]}
                                >
                                    <Select
                                        mode="multiple"
                                        showSearch
                                        placeholder="Busque y seleccione las agencias..."
                                        className="w-full min-h-10 h-auto rounded-lg"
                                        allowClear
                                        filterOption={(input, option) =>
                                            (option?.children as unknown as string)
                                                .toLowerCase()
                                                .includes(input.toLowerCase())
                                        }
                                    >
                                        {dataAgencias?.map((agencia: AgenciaDTO) => (
                                            <Select.Option key={agencia.agenciaID} value={agencia.agenciaID}>
                                                {agencia.nombre}
                                            </Select.Option>
                                        ))}
                                    </Select>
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