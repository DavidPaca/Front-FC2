import React from "react";
import { Tag } from "antd";
import { ConfianzaVM, NivelConfianza } from "../../../../types/flujoCajaOperativoEstadistico";

interface PanelProps {
    titulo: string;
    subtitulo?: string;
    icono?: React.ReactNode;
    /** Clases del recuadro del icono. Ej.: "bg-emerald-50 text-emerald-600". */
    tono?: string;
    extra?: React.ReactNode;
    /** Quita el padding interno para que una tabla ocupe todo el ancho. */
    sinPadding?: boolean;
    children: React.ReactNode;
}

/**
 * Tarjeta con encabezado, equivalente al `Card` del prototipo. Reutiliza el
 * mismo marcado que los paneles de Gestión de Riesgo y Flujo de Caja Operativo.
 */
export const Panel: React.FC<PanelProps> = ({
    titulo,
    subtitulo,
    icono,
    tono = "bg-blue-50 text-blue-600",
    extra,
    sinPadding,
    children,
}) => (
    // min-w-0 evita que una tabla ancha empuje la grilla y desborde la página:
    // el scroll horizontal queda dentro de la tabla, no en el <body>.
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm min-w-0">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
            {icono && (
                <div className={`w-6 h-6 rounded-md flex items-center justify-center text-[11px] ${tono}`}>{icono}</div>
            )}
            <div className="flex-1 min-w-0">
                <div className="text-[11px] font-bold text-slate-700">{titulo}</div>
                {subtitulo && <div className="text-[9px] text-slate-400">{subtitulo}</div>}
            </div>
            {extra && <span className="text-[9px] text-slate-400 whitespace-nowrap">{extra}</span>}
        </div>
        <div className={sinPadding ? "" : "p-3"}>{children}</div>
    </div>
);

interface NotaProps {
    /** Color del borde izquierdo y del fondo tenue. */
    tono?: "neutro" | "alerta" | "riesgo";
    children: React.ReactNode;
}

/** Bloque de nota metodológica (los `.nota` del prototipo). */
export const Nota: React.FC<NotaProps> = ({ tono = "neutro", children }) => {
    const estilos = {
        neutro: "bg-slate-50 border-l-slate-300 text-slate-500",
        alerta: "bg-amber-50/60 border-l-amber-400 text-slate-600",
        riesgo: "bg-red-50/50 border-l-red-400 text-slate-600",
    }[tono];

    return (
        <div className={`mt-3 px-3 py-2.5 rounded-lg border-l-2 text-[9.5px] leading-relaxed ${estilos}`}>{children}</div>
    );
};

const COLOR_CONFIANZA: Record<NivelConfianza, string> = {
    Alta: "bg-emerald-50 text-emerald-600",
    Media: "bg-amber-50 text-amber-600",
    Baja: "bg-red-50 text-red-500",
};

/** Etiqueta del semáforo de confianza de un rubro. */
export const TagConfianza: React.FC<{ confianza: ConfianzaVM }> = ({ confianza }) => (
    <Tag
        title={confianza.detalle}
        className={`text-[9px] rounded-lg font-semibold px-2 py-0.5 border-none ${COLOR_CONFIANZA[confianza.nivel]}`}
    >
        {confianza.nivel}
    </Tag>
);

/** Etiqueta del modelo ganador. */
export const TagModelo: React.FC<{ modelo: string }> = ({ modelo }) => (
    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{modelo}</span>
);
