import React from "react";

export interface KpiItem {
    label: string;
    valor: string;
    /** Texto de apoyo bajo el valor. */
    pie: string;
    /** Color del borde superior de la tarjeta. */
    borde: string;
    claseValor?: string;
    clasePie?: string;
}

const TarjetaKpi: React.FC<KpiItem> = ({ label, valor, pie, borde, claseValor, clasePie }) => (
    <div
        className="bg-white rounded-lg border border-slate-200 shadow-sm px-2.5 py-2 md:px-2 md:py-1.5 flex flex-col gap-0.5 min-w-0"
        style={{ borderTop: `3px solid ${borde}` }}
    >
        <div
            className="text-[9px] font-semibold uppercase tracking-wider text-slate-400 truncate"
            title={label}
        >
            {label}
        </div>
        <div
            className={`font-mono font-medium tracking-tight truncate text-[14px] md:text-[12px] lg:text-[13.5px] 2xl:text-[15px] ${claseValor || "text-slate-800"
                }`}
            title={valor}
        >
            {valor}
        </div>
        <div
            className={`text-[9px] font-medium leading-tight line-clamp-2 ${clasePie || "text-slate-400"}`}
            title={pie}
        >
            {pie}
        </div>
    </div>
);

/**
 * Fila de indicadores adaptable:
 *   · pantallas pequeñas (< 768 px) → una tarjeta por fila, a ancho completo;
 *   · desde 768 px → **siempre una sola fila**, repartiendo el ancho entre
 *     todas las tarjetas (nunca se parte en dos líneas).
 * Los valores largos se truncan y el texto completo queda en el `title`.
 */
export const FilaKpis: React.FC<{ items: KpiItem[] }> = ({ items }) => (
    <>
        <div className="fcoe-kpis grid gap-1.5" style={{ ["--kpi-cols" as string]: items.length } as React.CSSProperties}>
            {items.map((k) => (
                <TarjetaKpi key={k.label} {...k} />
            ))}
        </div>
        <style>{`
            .fcoe-kpis { grid-template-columns: 1fr; }
            @media (min-width: 768px) {
                .fcoe-kpis { grid-template-columns: repeat(var(--kpi-cols), minmax(0, 1fr)); }
            }
        `}</style>
    </>
);

export default FilaKpis;
