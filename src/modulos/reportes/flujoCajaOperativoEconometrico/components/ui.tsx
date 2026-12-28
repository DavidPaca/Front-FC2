import React from "react";
import { Tooltip } from "antd";
import { NivelConfianzaMotor } from "../../../../types/motorFC";

export const COLOR = {
    acento: "#1d4f91",
    historia: "#94a3b8",
    pos: "#059669",
    neg: "#dc2626",
    aviso: "#d97706",
};

export const tono = (v: number) => (v >= 0 ? "econ-pos" : "econ-neg");

/** Estilos de las tablas del motor; se montan una vez en VistaEconometrica. */
export const EstilosEcon: React.FC = () => (
    <style>{`
        .econ-dat { width: 100%; border-collapse: collapse; font-size: 10px; font-variant-numeric: tabular-nums; }
        .econ-dat th { font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: #94a3b8;
            text-align: right; padding: 6px 8px; border-bottom: 1px solid #e2e8f0; white-space: nowrap; background: #f8fafc; }
        .econ-dat td { padding: 5px 8px; text-align: right; border-bottom: 1px solid #f1f5f9; white-space: nowrap; color: #334155; }
        .econ-dat .izq { text-align: left; }
        .econ-dat td.concepto { text-align: left; color: #1e293b; font-weight: 500; white-space: normal; min-width: 180px; }
        .econ-dat .cod { display: block; font-family: ui-monospace, Menlo, monospace; font-size: 9px; color: #94a3b8; font-weight: 400; }
        .econ-dat tbody tr:hover > td { background: #f8fafc; }
        .econ-dat tr.grp > td { background: #f1f5f9 !important; font-size: 9px; font-weight: 600; text-transform: uppercase;
            letter-spacing: .05em; color: #64748b; text-align: left; }
        .econ-dat tr.sub > td { background: #f8fafc; font-weight: 700; color: #0f172a; }
        .econ-dat tr.tot > td { background: #0f172a !important; color: #fff; font-weight: 700; }
        .econ-dat tr.tot .econ-pos { color: #34d399; } .econ-dat tr.tot .econ-neg { color: #f87171; }
        .econ-dat td.mejor { background: #ecfdf5; color: #047857; font-weight: 700; }
        .econ-pos { color: #059669; } .econ-neg { color: #dc2626; } .econ-t3 { color: #94a3b8; }
    `}</style>
);

export const Encabezado: React.FC<{ titulo: string; sub?: string; meta?: [string, React.ReactNode][] }> = ({ titulo, sub, meta }) => (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-1">
        <div>
            <h2 className="text-sm font-black text-slate-800 m-0">{titulo}</h2>
            {sub && <p className="text-[10px] text-slate-500 m-0">{sub}</p>}
        </div>
        {meta && (
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-400">
                {meta.map(([k, v]) => (
                    <span key={k}>
                        {k}: <b className="text-slate-600 font-semibold">{v}</b>
                    </span>
                ))}
            </div>
        )}
    </div>
);

export const Cifras: React.FC<{ children: React.ReactNode; columnas?: 4 | 5 }> = ({ children, columnas = 5 }) => (
    <div className={`grid grid-cols-2 gap-1.5 ${columnas === 5 ? "md:grid-cols-5" : "md:grid-cols-4"}`}>{children}</div>
);

export const Cifra: React.FC<{ et: string; v: React.ReactNode; d?: React.ReactNode; titulo?: string; borde?: string }> = ({
    et,
    v,
    d,
    titulo,
    borde = "#3b82f6",
}) => (
    <div
        className="bg-white rounded-lg border border-slate-200 shadow-sm p-1.5 flex flex-col gap-0.5 min-w-0"
        style={{ borderTop: `3px solid ${borde}` }}
        title={titulo}
    >
        <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{et}</div>
        <div className="text-[12px] font-semibold text-slate-800 tracking-tight">{v}</div>
        {d && <div className="text-[9px] font-medium text-slate-500 truncate">{d}</div>}
    </div>
);

export const Panel: React.FC<{
    titulo?: string;
    sub?: string;
    der?: React.ReactNode;
    nota?: React.ReactNode;
    sinRelleno?: boolean;
    children: React.ReactNode;
}> = ({ titulo, sub, der, nota, sinRelleno, children }) => (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-w-0">
        {(titulo || der) && (
            <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                {titulo && <h3 className="text-[11px] font-semibold text-slate-800 m-0">{titulo}</h3>}
                {sub && <span className="text-[9px] text-slate-400">{sub}</span>}
                {der && <div className="ml-auto">{der}</div>}
            </div>
        )}
        {sinRelleno ? <div className="overflow-x-auto">{children}</div> : <div className="p-3">{children}</div>}
        {nota && <div className="px-3 py-2 border-t border-slate-100 bg-slate-50/60 text-[10px] text-slate-500 leading-relaxed space-y-1">{nota}</div>}
    </section>
);

type NivelEstado = "ok" | "mal" | NivelConfianzaMotor;

const ESTILO_ESTADO: Record<NivelEstado, string> = {
    ok: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Alta: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Media: "bg-amber-50 text-amber-700 border-amber-200",
    mal: "bg-red-50 text-red-600 border-red-200",
    Baja: "bg-red-50 text-red-600 border-red-200",
};

export const Estado: React.FC<{ nivel: NivelEstado; titulo?: string; children: React.ReactNode }> = ({ nivel, titulo, children }) => (
    <Tooltip title={titulo}>
        <span className={`inline-block px-1.5 py-px rounded-full border text-[9px] font-semibold ${ESTILO_ESTADO[nivel]}`}>{children}</span>
    </Tooltip>
);

/** Histórico (gris) y, punteada, la proyección llevada a un mes. */
export const Chispa: React.FC<{ historia: number[]; proyeccion: number; ancho?: number; alto?: number }> = ({
    historia,
    proyeccion,
    ancho = 96,
    alto = 24,
}) => {
    const v = [...historia, proyeccion].filter((x) => x != null && Number.isFinite(x));
    if (historia.length < 1 || v.length < 2) return null;
    const min = Math.min(...v);
    const rango = Math.max(...v) - min || 1;
    const X = (i: number) => 1 + (i / historia.length) * (ancho - 4);
    const Y = (x: number) => alto - 3 - ((x - min) / rango) * (alto - 6);
    const linea = historia.map((x, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(x).toFixed(1)}`).join("");
    const n = historia.length;
    return (
        <svg width={ancho} height={alto} className="block" aria-hidden="true">
            <path d={linea} fill="none" stroke={COLOR.historia} strokeWidth="1.2" />
            <path d={`M${X(n - 1)},${Y(historia[n - 1])}L${X(n)},${Y(proyeccion)}`} fill="none" stroke={COLOR.acento} strokeWidth="1.4" strokeDasharray="2 2" />
            <circle cx={X(n)} cy={Y(proyeccion)} r="2.2" fill={COLOR.acento} />
        </svg>
    );
};

export interface FilaBarra {
    n: string;
    v: number;
    color?: string;
    parte?: number;
}

export const BarrasH: React.FC<{ filas: FilaBarra[]; color?: string; fmt: (f: FilaBarra) => string }> = ({ filas, color = COLOR.acento, fmt }) => {
    const max = Math.max(1, ...filas.map((f) => Math.abs(f.v)));
    return (
        <div className="space-y-1">
            {filas.map((f) => (
                <div key={f.n} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-center gap-2">
                    <span className="text-[10px] text-slate-600 truncate" title={f.n}>
                        {f.n}
                    </span>
                    <span className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <span className="block h-full rounded-full" style={{ width: `${(100 * Math.abs(f.v)) / max}%`, background: f.color ?? color }} />
                    </span>
                    <span className="text-[10px] text-slate-700 font-mono whitespace-nowrap">{fmt(f)}</span>
                </div>
            ))}
        </div>
    );
};

export const Vacio: React.FC<{ titulo: string; children?: React.ReactNode }> = ({ titulo, children }) => (
    <div className="text-center py-8 px-4 text-[11px] text-slate-500">
        <div className="text-[12px] font-semibold text-slate-700 mb-1">{titulo}</div>
        {children}
    </div>
);
