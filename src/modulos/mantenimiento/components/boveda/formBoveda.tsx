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

    /////////// LA BARRA COMPLETA (100%) VA DESDE EL CUPO INFERIOR HASTA EL CUPO SUPERIOR ////////////
    const rangoValido = limiteSuperior > limiteInferior;
    const rangoTotal = rangoValido ? limiteSuperior - limiteInferior : 0;

    /////////// POSICIÓN DEL SALDO ÓPTIMO DENTRO DEL RANGO (0% = CUPO INFERIOR | 100% = CUPO SUPERIOR) ////////////
    const porcOptimo = rangoValido
        ? Math.min(Math.max(((saldoOptimo - limiteInferior) / rangoTotal) * 100, 0), 100)
        : 0;

    /////////// QUÉ TANTO SE ALEJA DEL CENTRO: 0 = CENTRADO (ÓPTIMO) | 1 = PEGADO A UN LÍMITE ////////////
    const desviacion = rangoValido ? Math.abs(porcOptimo - 50) / 50 : 1;

    /////////// SEMÁFORO: VERDE EN LA ZONA ÓPTIMA, ÁMBAR AL ALEJARSE Y ROJO CERCA DE LOS LÍMITES ////////////
    const semaforo = !rangoValido
        ? { texto: "Rango no válido", color: "#ef4444", clase: "text-red-600", fondo: "bg-red-50" }
        : desviacion <= 0.33
            ? { texto: "Nivel óptimo", color: "#10b981", clase: "text-emerald-600", fondo: "bg-emerald-50" }
            : desviacion <= 0.66
                ? { texto: "En alerta", color: "#f59e0b", clase: "text-amber-600", fondo: "bg-amber-50" }
                : { texto: "Nivel crítico", color: "#ef4444", clase: "text-red-600", fondo: "bg-red-50" };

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
                <div className="max-h-[75vh] md:max-h-[82vh] overflow-y-auto p-6 space-y-4 pr-4">

                    {/* SECCIÓN 1 — IDENTIFICACIÓN */}
                    <div className="space-y-3">
                        <div className="border-b border-slate-100 pb-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Identificación
                            </h3>
                        </div>

                        <Row gutter={[10, 16]}>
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
                    <div className="space-y-3">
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
                        <Row gutter={[10, 16]}>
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
                    <div className="space-y-3">
                        <div className="border-b border-slate-100 pb-0">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Responsables
                            </h3>
                        </div>

                        <Row gutter={[10, 16]}>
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
                        <div className="flex items-center justify-between gap-2 mb-4">
                            <div className="flex items-center gap-2">
                                <span className="text-lg">📊</span>
                                <div>
                                    <h4 className="text-sm font-semibold text-slate-700 m-0">Vista de Cupos</h4>
                                    <p className="text-xs text-slate-400 m-0">Representación del rango de efectivo</p>
                                </div>
                            </div>

                            {/* 🚦 Etiqueta de estado del semáforo según qué tan centrado está el Saldo Óptimo */}
                            {tieneValores && (
                                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${semaforo.fondo} ${semaforo.clase}`}>
                                    {semaforo.texto}
                                </span>
                            )}
                        </div>

                        {/* 📌 Nombres de referencia de la barra — TOTALMENTE ESTÁTICOS */}
                        <div className="grid grid-cols-3 text-xs text-slate-500 font-medium mb-1 select-none">
                            <span className="text-left">Cupo inferior</span>
                            <span className="text-center">Nivel óptimo</span>
                            <span className="text-right">Cupo superior</span>
                        </div>

                        {/* 🕹️ Barra contenedora con las zonas del semáforo */}
                        <div className="relative w-full h-4 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                            {tieneValores && rangoValido && (
                                <>
                                    {/* 🚦 Zonas: rojo en los extremos (cerca de los cupos), ámbar de transición y verde al centro */}
                                    <div
                                        className="absolute inset-0"
                                        style={{
                                            background: "linear-gradient(to right, #ef4444 0%, #f59e0b 25%, #10b981 50%, #f59e0b 75%, #ef4444 100%)"
                                        }}
                                    />

                                    {/* 📍 Marcador del Saldo Óptimo: se desplaza en tiempo real dentro del rango */}
                                    <div
                                        className="absolute top-0 bottom-0 w-1 bg-slate-800 rounded-full z-10 shadow ring-2 ring-white transition-all duration-300 ease-out"
                                        style={{ left: `calc(${porcOptimo}% - 2px)` }}
                                    />
                                </>
                            )}
                        </div>

                        {/* 📌 Valores monetarios dinámicos — TOTALMENTE ESTÁTICOS EN SU POSICIÓN */}
                        <div className="grid grid-cols-3 text-xs font-semibold mt-1">
                            <span className="text-left text-slate-600">{formatoMoneda(limiteInferior)}</span>
                            {/* El Nivel Óptimo toma el color del semáforo según su posición */}
                            <span className={`text-center ${tieneValores ? semaforo.clase : "text-slate-600"}`}>
                                {formatoMoneda(saldoOptimo)}
                            </span>
                            <span className="text-right text-slate-600">{formatoMoneda(limiteSuperior)}</span>
                        </div>
                    </div>
                </div>
            </Form>
        </Modal>
    );
};

export default FormBoveda;