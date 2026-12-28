import React, { useEffect, useState } from "react";
import { Alert, Button, Progress, Tag, Tooltip } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { MotorFCProyeccionDiariaDTO } from "../../../../types/motorFC";
import { avanceDe, SeleccionDiariaEstado } from "../hooks/useSeleccionDiaria";
import { fFechaHora, fHora, MODO_SELECCION } from "../utils/diaria";

/** «Modelos: completo · 23/12/2026 02:40»: la selección con la que se proyecta. */
export const EtiquetaModelos: React.FC<{ S: SeleccionDiariaEstado; D?: MotorFCProyeccionDiariaDTO }> = ({ S, D }) => {
    const v = S.estado?.vigente;
    const modo = v?.modo ?? D?.seleccion.modo;
    const generadaEn = v?.generadaEn ?? D?.seleccion.generadaEn;
    if (!modo) {
        if (!D || D.corrida.seleccionVigente) return null;
        return <Tag color="gold">Modelos: sin selección vigente</Tag>;
    }
    return (
        <Tooltip title="Selección de modelos con la que se proyecta este corte. Cargar saldos diarios nuevos la invalida.">
            <Tag color={modo === "completo" ? "green" : "blue"}>
                Modelos: {MODO_SELECCION[modo]}
                {generadaEn ? ` · ${fFechaHora(generadaEn)}` : ""}
            </Tag>
        </Tooltip>
    );
};

/** Barra de avance de la corrida en curso y los avisos al pulsar o al terminar. */
const AvanceSeleccion: React.FC<{ S: SeleccionDiariaEstado }> = ({ S }) => {
    // Re-render cada 30 s para que el tiempo restante no quede congelado entre consultas iguales
    const [, setTic] = useState(0);
    useEffect(() => {
        if (!S.enCurso) return;
        const t = setInterval(() => setTic((x) => x + 1), 30000);
        return () => clearInterval(t);
    }, [S.enCurso]);

    const A = S.aviso;
    return (
        <>
            {S.enCurso && S.estado && <EnCurso S={S} />}
            {A?.tipo === "terminada" && (
                <Alert
                    type="success"
                    showIcon
                    closable
                    onClose={S.cerrarAviso}
                    message={`Modelos elegidos (${MODO_SELECCION[A.modo]}) con ${A.nOrigenes} orígenes de prueba en ${Math.max(1, Math.round(A.duracionSeg / 60))} min. La proyección ya usa la selección nueva.`}
                />
            )}
            {A?.tipo === "vigente" && (
                <Alert
                    type="info"
                    showIcon
                    closable
                    onClose={S.cerrarAviso}
                    message={
                        A.modo === "completo" && A.pedido === "rapido"
                            ? `Ya hay un análisis completo de estos datos${A.generadaEn ? ` (${fFechaHora(A.generadaEn)})` : ""}; tiene prioridad y se mantiene.`
                            : `Los modelos ya están elegidos para estos datos (${MODO_SELECCION[A.modo]}${A.generadaEn ? `, ${fFechaHora(A.generadaEn)}` : ""}); no hace falta volver a calcular.`
                    }
                />
            )}
            {A?.tipo === "error" && (
                <Alert
                    type="error"
                    showIcon
                    closable
                    onClose={S.cerrarAviso}
                    message="No se pudieron elegir los modelos"
                    description={A.mensaje}
                    action={
                        A.modo && S.puedeElegir ? (
                            <Button size="small" icon={<ReloadOutlined />} onClick={() => S.iniciar(A.modo!)}>
                                Volver a intentar
                            </Button>
                        ) : undefined
                    }
                />
            )}
        </>
    );
};

const EnCurso: React.FC<{ S: SeleccionDiariaEstado }> = ({ S }) => {
    const e = S.estado!;
    const a = avanceDe(e);
    const modo = e.modo === "completo" ? "Análisis completo" : "Selección rápida";
    const partes = [
        a.total > 0 ? `${a.hechos} de ${a.total} fechas (${a.pct} %)` : "preparando",
        a.iniciadaEn ? `iniciado ${fHora(a.iniciadaEn)}` : null,
        a.faltanMin != null ? `faltan ~${a.faltanMin} min` : null,
    ].filter(Boolean);
    return (
        <Alert
            type="info"
            showIcon
            message={`${modo} de modelos en curso · ${partes.join(" · ")}`}
            description={
                <div className="space-y-1">
                    <Progress percent={a.pct} size="small" status="active" showInfo={false} />
                    <span className="text-[11px] text-slate-500">
                        Puede seguir consultando o salir de la pantalla; al terminar la proyección se recalcula sola.
                    </span>
                </div>
            }
        />
    );
};

export default AvanceSeleccion;
