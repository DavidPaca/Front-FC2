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
            width={720}        // ← AMPLIADO para distribuir campos horizontalmente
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
                            form="agenciaFormId" // ← CRUCIAL: Vincula este botón externo con el submit del formulario
                            className="bg-blue-600 hover:bg-blue-700 border-none rounded-lg h-8 px-4 font-medium shadow-sm text-xs"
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
                className="space-y-3"
                size="small"
            >
                <div className="max-h-[75vh] md:max-h-[80vh] overflow-y-auto p-5 space-y-4 pr-4">
                    {/* SECCIÓN 1 — IDENTIFICACIÓN */}
                    <div className="space-y-3">
                        <Row gutter={[8, 16]}>

                            {/* Nombre */}
                            <Col xs={24} md={14}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Nombre de la agencia / sucursal</span>}
                                    name="nombre"
                                    rules={[{ required: true, message: "Por favor ingresa el nombre de la agencia" }]}
                                    className="mb-4"
                                >
                                    <Input placeholder="Ej. Agencia Centro Cuenca" className="rounded-lg h-10 text-xs" size="small" />
                                </Form.Item>
                            </Col>
                            {/* Código interno */}
                            <Col xs={24} md={5}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Código interno</span>}
                                    name="codigoInterno"
                                    rules={[{ required: true, message: "Requerido" }]}
                                    className="mb-4"
                                >
                                    <Input placeholder="Ej. AGC-001" className="rounded-lg h-10 text-xs" size="small" />
                                </Form.Item>
                            </Col>
                            {/* Número de bóvedas */}
                            <Col xs={24} md={5}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Num de bóvedas</span>}
                                    name="numeroBovedas"
                                    rules={[{ required: true, message: "Requerido" }]}
                                    className="mb-4"
                                >
                                    <InputNumber
                                        placeholder="0"
                                        className="w-full rounded-lg h-10 flex items-center text-xs"
                                        size="small"
                                        min={0}
                                    />
                                </Form.Item>
                            </Col>
                            {/* Dirección */}
                            <Col xs={24} md={24}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Dirección</span>}
                                    name="direccion"
                                    rules={[{ required: true, message: "Por favor ingresa la dirección" }]}
                                    className="mb-4"
                                >
                                    <Input.TextArea
                                        placeholder="Calle, número, sector..."
                                        autoSize={{ minRows: 2, maxRows: 3 }}
                                        className="rounded-lg text-xs"
                                        size="small"
                                    />
                                </Form.Item>
                            </Col>
                            {/* Horario */}
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Horario de atención</span>}
                                    name="horarioAtencionID"
                                    className="mb-4"
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10"
                                        size="large"
                                        // styles={{ popup: { root: { borderRadius: '8px' } } }}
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
                                    label={<span className="text-slate-600 font-medium text-[11px]">Código SEPS</span>}
                                    name="codigoSEPS"
                                    className="mb-4"
                                >
                                    <Input placeholder="A1" className="rounded-lg h-10 text-xs" size="small" />
                                </Form.Item>
                            </Col>
                            {/* Provincia */}
                            <Col xs={24} sm={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Provincia</span>}
                                    name="provinciaID"
                                    rules={[{ required: true, message: "Seleccione un provincia" }]}
                                    className="mb-4"
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10 w-full"
                                        size="large"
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
                                    label={<span className="text-slate-600 font-medium text-[11px]">Cantón</span>}
                                    name="cantonID"
                                    rules={[{ required: true, message: "Seleccione un cantón" }]}
                                    className="mb-4"
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10 w-full"
                                        size="large"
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
                                    label={<span className="text-slate-600 font-medium text-[11px]">Ciudad / Parroquia</span>}
                                    name="parroquiaID"
                                    rules={[{ required: true, message: "Seleccione una parroquia" }]}
                                    className="mb-4"
                                >
                                    <Select
                                        placeholder="Seleccione..."
                                        className="h-10 w-full"
                                        size="large"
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
                                    label={<span className="text-slate-600 font-medium text-[11px]">Nombre del responsable</span>}
                                    name="responsable"
                                    rules={[{ required: true, message: "Nombre del responsable requerido" }]}
                                    className="mb-4"
                                >
                                    <Input placeholder="Nombres y apellidos" className="rounded-lg h-10 text-xs" size="small" />
                                </Form.Item>
                            </Col>
                            {/* Número celular */}
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Número celular</span>}
                                    name="celular"
                                    rules={[{ required: true, message: "Celular requerido" }]}
                                    className="mb-4"
                                >
                                    <Input placeholder="09X XXX XXXX" className="rounded-lg h-10 text-xs" size="small" />
                                </Form.Item>
                            </Col>
                            {/* Número IP */}
                            <Col xs={24} md={8}>
                                <Form.Item
                                    label={<span className="text-slate-600 font-medium text-[11px]">Número IP</span>}
                                    name="numeroIP"
                                    rules={[{ required: true, message: "IP requerida" }]}
                                    className="mb-4"
                                >
                                    <Input placeholder="192.168.X.X" className="rounded-lg h-10 text-xs" size="small" />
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