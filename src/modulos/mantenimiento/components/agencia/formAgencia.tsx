import React, { use, useEffect, useRef, useState } from "react";
import { Form, Input, Select, InputNumber, Button, Space, Row, Col, Modal } from "antd";
import useService from "../../../../hooks/useService";

import { AgenciaDTO, insertAgenciaDTO } from "../../../../types/agencia";
import { Provincia } from "../../../../types/provincia";
import { getAllProvincia } from "../../../../services/provinciaService";
import { Canton } from "../../../../types/canton";
import { GetCantonByProvincia } from "../../../../services/cantonService";
import { ParroquiaDTO } from "../../../../types/parroquia";
import { getParroquiaByProvinciaCanton } from "../../../../services/parroquiaService";
import { HorarioAtencion } from "../../../../types/horarioAtencion";
import { getAllHorarioAtencion } from "../../../../services/horarioAtencionService";

/////////// RECIBE DOS COMPONENTES DEL PADRE: DATA Y ONCLOSE ////////////
interface FormAgenciaProps {
    data: AgenciaDTO | null;
    onClose: () => void;
    onSave: (data: insertAgenciaDTO, id?: number) => void;
}

const FormAgencia: React.FC<FormAgenciaProps> = ({ data, onClose, onSave }) => {
    const dataCantonByProvinciaLoadedRef = useRef(false);

    const [selectedProvinciaCodigo, setSelectedProvinciaCodigo] = useState<string | null>(null);
    const [selectedCantonCodToParroquia, setSelectedCantonCodToParroquia] = useState<string | null>(null);

    //                      *******************************************************
    //**********************                      Obtencion Data                   *********************/
    //                      *******************************************************

    ///////////  DATA DE PROVINCIAS  /////////////
    const { data: dataProvincia, isLoading: dataProvinciaLoading, execute: dataProvinciaExecute } = useService<Provincia[]>(
        getAllProvincia,
        [],
        []
    );
    useEffect(() => {
        dataProvinciaExecute();
    }, []);

    ///////////  DATA DE CANTON  /////////////
    const { data: dataCantonByProvincia, isLoading: dataCantonLoading, execute: dataCantonExecute } = useService<Canton[]>(
        GetCantonByProvincia,
        [null, "EC"],  // parámetros iniciales
        [null]         // dependencia null = no ejecutar automáticamente al montar
    );
    useEffect(() => {
        // CONTROL CRUCIAL: Solo ejecuta si selectedProvinciaCodigo tiene un valor real y válido
        if (selectedProvinciaCodigo) {
            dataCantonExecute(selectedProvinciaCodigo, 'EC');
        }
    }, [selectedProvinciaCodigo]);


    ///////////  DATA DE PARROQUIA  /////////////
    const { data: dataParroquiaByProvinciaCanton, isLoading: dataParroquiaByProvinciaCantonLoading, execute: dataParroquiaByProvinciaCantonExecute } = useService<ParroquiaDTO[]>(
        getParroquiaByProvinciaCanton,
        [
            selectedProvinciaCodigo ? Number(selectedProvinciaCodigo).toString() : null,
            selectedCantonCodToParroquia ? Number(selectedCantonCodToParroquia).toString() : null
        ],
        [selectedProvinciaCodigo, selectedCantonCodToParroquia] // Agregamos las dependencias para que reaccione a los cambios
    );

    ///////////  DATA DE HORARIO ATENCION  /////////////
    const { data: dataHorarioAtencion, isLoading: dataHorarioAtencionLoading, execute: dataHorarioAtencionExecute } = useService<HorarioAtencion[]>(
        getAllHorarioAtencion,
        [],
        []
    );
    useEffect(() => {
        dataHorarioAtencionExecute();
    }, []);
    // console.log("DATA HORARIO ATENCION: ", dataHorarioAtencion);

    /////////// PERMITE CONTROLARLO DESDE EL CODIGO (LIMPIAR, CARGAR DATOS, ETC.) ///////////
    const [form] = Form.useForm();

    /////////// CARGA DATOS CUANDO SE ABRE EN MODO EDITAR (SE EJECUTA CADA VEZ QUE CAMBIA "DATA") ////////////
    useEffect(() => {
        if (data) {
            // console.log("DATA AGENCIA EN LA OPCION DE EDITAR (IF): ", data);
            form.setFieldsValue(data);   // Modo edición: pre-carga los campos con los datos de la fila
        } else {
            form.resetFields();   // Modo creación: asegura que el formulario esté limpio
            setSelectedProvinciaCodigo(null);
            setSelectedCantonCodToParroquia(null);
        }
    }, [data, form]);

    useEffect(() => {
        if (data && data.provinciaID && dataProvincia) {
            const codigoProvincia = dataProvincia!.find((prov: Provincia) => prov.provinciaID === data.provinciaID)?.codigo;
            setSelectedProvinciaCodigo(codigoProvincia!);
        }
    }, [dataProvincia]);

    useEffect(() => {
        if (data && data.cantonID && dataCantonByProvincia) {
            const codigoCanton = dataCantonByProvincia!.find((cant: Canton) => cant.cantonID === data.cantonID)?.codigo;
            setSelectedCantonCodToParroquia(codigoCanton!);
        }
    }, [dataCantonByProvincia]);

    /////////// SUBMIT, SE EJECUTA CUANDO EL FORMULARIO ES VALIDO Y EL USUARIO PRESIONA GUARDAR ////////////
    const onFinish = (values: any) => {
        const insertAgenciaDTO: insertAgenciaDTO = {
            ...values,
        };
        onSave(values, data?.agenciaID); // Envía los datos modificados junto con el ID de la agencia
    };

    return (
        <Modal
            title={data ? "✏️ Editar Agencia" : "🏢 Registrar Nueva Agencia"}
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
                            form="agenciaFormId" // ← CRUCIAL: Vincula este botón externo con el submit del formulario
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-10 px-6 font-medium shadow-sm"
                        >
                            {data ? "Actualizar Agencia" : "Guardar Agencia"}
                        </Button>
                    </Space>
                </div>
            }
        >
            <Form
                id="agenciaFormId" // ← ID único para que responda al botón del footer del Modal
                form={form}
                layout="vertical"       // Labels encima de cada campo
                onFinish={onFinish}     // Se llama cuando pasa todas las validaciones
                className="space-y-6"
            >
                <div className="max-h-[60vh] md:max-h-[65vh] overflow-y-auto p-6 space-y-6 pr-4">
                    {/* SECCIÓN 1 — IDENTIFICACIÓN */}
                    <div className="space-y-4">
                        <Row gutter={[10, 0]}>

                            {/* Nombre */}
                            <Col xs={24} md={14}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Nombre de la agencia / sucursal</span>}
                                    name="nombre"
                                    rules={[{ required: true, message: "Por favor ingresa el nombre de la agencia" }]}
                                >
                                    <Input placeholder="Ej. Agencia Centro Cuenca" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                            {/* Código interno */}
                            <Col xs={24} md={5}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Código interno</span>}
                                    name="codigoInterno"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <Input placeholder="Ej. AGC-001" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                            {/* Número de bóvedas */}
                            <Col xs={24} md={5}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Número de bóvedas</span>}
                                    name="numeroBovedas"
                                    rules={[{ required: true, message: "Requerido" }]}
                                >
                                    <InputNumber
                                        placeholder="0"
                                        className="w-full rounded-lg h-10 flex items-center"
                                        min={0}
                                    />
                                </Form.Item>
                            </Col>
                            {/* Dirección */}
                            <Col xs={24} md={24}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Dirección</span>}
                                    name="direccion"
                                    rules={[{ required: true, message: "Por favor ingresa la dirección" }]}
                                >
                                    <Input.TextArea
                                        placeholder="Calle, número, sector..."
                                        autoSize={{ minRows: 2, maxRows: 3 }}
                                        className="rounded-lg h-10"
                                    />
                                </Form.Item>
                            </Col>
                            {/* Horario */}
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Horario de atención</span>}
                                    name="horarioAtencionID"
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{ popup: { root: { borderRadius: '8px' } } }}
                                        loading={dataHorarioAtencionLoading}
                                        disabled={dataHorarioAtencionLoading}
                                        allowClear
                                    >
                                        {dataHorarioAtencion
                                            ?.map((horarioAtencion: HorarioAtencion) => (
                                                <Select.Option key={horarioAtencion.horarioAtencionID} value={horarioAtencion.horarioAtencionID}>
                                                    {horarioAtencion.nombre}
                                                </Select.Option>
                                            ))}
                                    </Select>
                                </Form.Item>
                            </Col>
                            {/* Código SEPS */}
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Código SEPS</span>}
                                    name="codigoSEPS"
                                >
                                    <Input placeholder="A1" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                            {/* Provincia */}
                            <Col xs={24} sm={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Provincia</span>}
                                    name="provinciaID"
                                    rules={[{ required: true, message: "Seleccione un provincia" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        // popupClassName="rounded-lg"
                                        styles={{
                                            popup: {
                                                root: { borderRadius: '8px' }
                                            }
                                        }}
                                        loading={dataProvinciaLoading}
                                        disabled={dataProvinciaLoading}
                                        allowClear
                                        onChange={(value: string) => {
                                            const codigoProvincia = dataProvincia!.find((prov: Provincia) => prov.provinciaID === Number(value))?.codigo;
                                            setSelectedProvinciaCodigo(codigoProvincia!);
                                            setSelectedCantonCodToParroquia(null);
                                            // form.setFieldsValue({ nombre: undefined, parroquiaID: undefined });
                                        }}
                                    >
                                        {dataProvincia
                                            ?.filter((prov: Provincia) => prov.paisIso2 === "EC" && prov.codigo !== "00")
                                            .map((prov: Provincia) => (
                                                <Select.Option key={prov.codigo} value={prov.provinciaID}>
                                                    {prov.nombre}
                                                </Select.Option>
                                            ))}
                                    </Select>
                                </Form.Item>
                            </Col>

                            {/* Cantón */}
                            <Col xs={24} sm={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Cantón</span>}
                                    name="cantonID"
                                    rules={[{ required: true, message: "Seleccione un cantón" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{
                                            popup: {
                                                root: { borderRadius: '8px' }
                                            }
                                        }}
                                        loading={dataCantonLoading}
                                        disabled={dataCantonLoading || !selectedProvinciaCodigo}
                                        allowClear
                                        onChange={(value: string) => {
                                            const codigoCanton = dataCantonByProvincia!.find((cant: Canton) => cant.cantonID === Number(value))?.codigo;
                                            setSelectedCantonCodToParroquia(codigoCanton!);
                                        }}
                                    >
                                        {dataCantonByProvincia?.map((cant: Canton) => (
                                            <Select.Option key={cant.cantonID} value={cant.cantonID}>
                                                {cant.nombre}
                                            </Select.Option>
                                        ))}
                                    </Select>
                                </Form.Item>
                            </Col>
                            {/* Ciudad / Parroquia */}
                            <Col xs={24} sm={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Ciudad / Parroquia</span>}
                                    name="parroquiaID"
                                    rules={[{ required: true, message: "Seleccione una parroquia" }]}
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        styles={{
                                            popup: {
                                                root: { borderRadius: '8px' }
                                            }
                                        }}
                                        loading={dataParroquiaByProvinciaCantonLoading}
                                        disabled={dataParroquiaByProvinciaCantonLoading || !selectedCantonCodToParroquia}
                                    >
                                        {dataParroquiaByProvinciaCanton?.map((parroquia: ParroquiaDTO) => (
                                            <Select.Option key={parroquia.parroquiaID} value={parroquia.parroquiaID}>
                                                {parroquia.nombreParroquia}
                                            </Select.Option>
                                        ))}
                                    </Select>
                                </Form.Item>
                            </Col>
                            {/* Nombre del responsable */}
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Nombre del responsable</span>}
                                    name="responsable"
                                    rules={[{ required: true, message: "Nombre del responsable requerido" }]}
                                >
                                    <Input placeholder="Nombres y apellidos" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                            {/* Número celular */}
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Número celular</span>}
                                    name="celular"
                                    rules={[{ required: true, message: "Celular requerido" }]}
                                >
                                    <Input placeholder="09X XXX XXXX" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                            {/* Número IP */}
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium">Número IP</span>}
                                    name="numeroIP"
                                    rules={[{ required: true, message: "IP requerida" }]}
                                >
                                    <Input placeholder="192.168.X.X" className="rounded-lg h-10" />
                                </Form.Item>
                            </Col>
                        </Row>
                    </div>
                </div>
            </Form>
        </Modal>
    );
};

export default FormAgencia;