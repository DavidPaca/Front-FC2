import React, { useState } from "react";
import { Button, Dropdown, Popconfirm, Space } from "antd";
import { DownOutlined, ReloadOutlined } from "@ant-design/icons";
import { SeleccionDiariaEstado } from "../hooks/useSeleccionDiaria";

interface Props {
    S: SeleccionDiariaEstado;
    deshabilitado?: boolean;
}

const Texto: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="block max-w-xs text-[11px]">{children}</span>;

/**
 * Un solo botón visible (modo rápido); el completo va en la flechita y con un
 * aviso más fuerte, para no lanzar por error un cálculo de más de media hora.
 */
const BotonSeleccion: React.FC<Props> = ({ S, deshabilitado }) => {
    const [confirmarCompleto, setConfirmarCompleto] = useState(false);
    if (!S.puedeElegir) return null;

    const ocupado = S.enCurso || S.iniciando;
    const texto = S.enCurso ? "Eligiendo modelos…" : "Elegir modelos";

    return (
        <Popconfirm
            open={confirmarCompleto}
            onOpenChange={(v) => !v && setConfirmarCompleto(false)}
            title="Análisis completo de modelos"
            description={
                <Texto>
                    Prueba todos los métodos, incluidos los más lentos, en cada rubro y horizonte. <b>Tarda más de media hora.</b> Si está programado,
                    corre solo cada noche cuando hay saldos diarios nuevos: úselo solo si no puede esperar. Puede seguir trabajando mientras calcula.
                </Texto>
            }
            okText="Correr análisis completo"
            cancelText="Cancelar"
            okButtonProps={{ danger: true }}
            onConfirm={() => {
                setConfirmarCompleto(false);
                S.iniciar("completo");
            }}
            placement="bottomRight"
        >
            <Space.Compact>
                <Popconfirm
                    title="Elegir los modelos diarios"
                    description={
                        <Texto>
                            Modo rápido: prueba los métodos principales con los saldos hasta el corte y tarda unos minutos. Úselo después de cargar saldos
                            diarios nuevos. Un análisis completo de los mismos datos tiene prioridad y no se reemplaza.
                        </Texto>
                    }
                    okText="Elegir modelos"
                    cancelText="Cancelar"
                    onConfirm={() => S.iniciar("rapido")}
                    disabled={ocupado || deshabilitado}
                >
                    <Button className="h-10 rounded-l-lg" icon={<ReloadOutlined />} loading={ocupado} disabled={deshabilitado}>
                        {texto}
                    </Button>
                </Popconfirm>
                <Dropdown
                    trigger={["click"]}
                    disabled={ocupado || deshabilitado}
                    menu={{
                        items: [{ key: "completo", label: "Análisis completo (más de 30 min)" }],
                        onClick: () => setConfirmarCompleto(true),
                    }}
                >
                    <Button className="h-10 rounded-r-lg" icon={<DownOutlined />} disabled={ocupado || deshabilitado} aria-label="Más opciones de selección" />
                </Dropdown>
            </Space.Compact>
        </Popconfirm>
    );
};

export default BotonSeleccion;
