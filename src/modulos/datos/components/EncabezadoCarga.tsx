import React from "react";

interface Props {
    icono: React.ReactNode;
    titulo: string;
    descripcion: string;
}

const EncabezadoCarga: React.FC<Props> = ({ icono, titulo, descripcion }) => (
    <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-l-8 border-l-blue-600 flex items-center gap-2">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-2 rounded-xl flex items-center justify-center shadow-inner border border-blue-200/50 text-blue-600 text-lg">
            {icono}
        </div>
        <div className="space-y-0.5">
            <h1 className="text-base md:text-lg font-black text-slate-800 tracking-tight leading-none">{titulo}</h1>
            <p className="text-[10px] text-slate-400 font-medium m-0">{descripcion}</p>
        </div>
    </div>
);

export default EncabezadoCarga;
