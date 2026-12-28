/** $1,234,567 — con signo antes del símbolo para negativos. */
export const fmtUSD = (v: number): string =>
    `${v < 0 ? "-" : ""}$${Math.round(Math.abs(v)).toLocaleString("en-US")}`;

/** $18.40M / $412K — para ejes y etiquetas compactas. */
export const fmtCompacto = (v: number): string => {
    const abs = Math.abs(v);
    const signo = v < 0 ? "-" : "";
    if (abs >= 1e6) return `${signo}$${(abs / 1e6).toFixed(2)}M`;
    if (abs >= 1e3) return `${signo}$${Math.round(abs / 1e3)}K`;
    return `${signo}$${Math.round(abs)}`;
};

/** 15 oct 2026 */
export const fmtFecha = (iso: string): string =>
    new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("es-EC", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

/** dd/mm/aaaa a partir de una fecha ISO. */
export const fechaDMA = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export const COLORES = {
    azul: "#2563eb",
    verde: "#10b981",
    rojo: "#f43f5e",
    ambar: "#f59e0b",
    violeta: "#8b5cf6",
    eje: "#64748b",
    grilla: "#eef0f3",
};
