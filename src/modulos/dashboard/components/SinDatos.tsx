import React from "react";
import { DatabaseOutlined } from "@ant-design/icons";

/** Bloque «Sin datos»: la sección no tiene información real que mostrar. */
const SinDatos: React.FC<{ motivo?: string; alto?: number; compacto?: boolean }> = ({ motivo, alto, compacto }) => (
    <div
        className={`flex flex-col items-center justify-center text-center text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-lg ${compacto ? "py-2 px-2" : "py-6 px-4"}`}
        style={alto ? { minHeight: alto } : undefined}
    >
        {!compacto && <DatabaseOutlined className="text-xl mb-1" />}
        <b className="text-slate-500 text-[12px]">Sin datos</b>
        {motivo && <span className="text-[11px] mt-0.5 max-w-[420px]">{motivo}</span>}
    </div>
);

export default SinDatos;
