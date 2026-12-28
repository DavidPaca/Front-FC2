import dayjs from "dayjs";
import { EstructuraCarga } from "../../../types/cargaDatos";

export interface DefEstructura {
    codigo: EstructuraCarga;
    label: string;
    descripcion: string;
}

/** Orden en que se cargan las estructuras de un corte nuevo. */
export const ESTRUCTURAS: DefEstructura[] = [
    { codigo: "D01", label: "Depósitos", descripcion: "Captaciones a la vista y a plazo del corte." },
    { codigo: "C01", label: "Operaciones concedidas", descripcion: "Créditos otorgados en el mes del corte." },
    { codigo: "C02", label: "Saldos de cartera", descripcion: "Saldo de cada operación de crédito vigente al corte." },
    { codigo: "S01", label: "Socios", descripcion: "Socios y sus certificados de aportación al corte." },
];

export const BALANCES: (DefEstructura & { periodicidad: string })[] = [
    {
        codigo: "B11",
        label: "Mensual",
        periodicidad: "mes",
        descripcion: "Balance de cierre de mes. Alimenta la proyección econométrica del flujo de caja.",
    },
    {
        codigo: "B13",
        label: "Diario",
        periodicidad: "día",
        descripcion: "Saldos contables diarios, un día por archivo. Alimentan la posición diaria.",
    },
];

export const ACCEPT = ".xml,.zip";

export const esEstructura = (v: string | null): v is EstructuraCarga =>
    !!v && ESTRUCTURAS.some((e) => e.codigo === v);

/** Estructuras anteriores a `codigo` en el orden de carga que aún no se subieron en esta sesión. */
export const previasPendientes = (codigo: EstructuraCarga, subidas: ReadonlySet<EstructuraCarga>): DefEstructura[] => {
    const i = ESTRUCTURAS.findIndex((e) => e.codigo === codigo);
    return ESTRUCTURAS.slice(0, Math.max(i, 0)).filter((e) => !subidas.has(e.codigo));
};

// ── Archivos ────────────────────────────────────────────────────

export const formatoTamano = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const extensiones = (accept: string) =>
    accept
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);

export const formatosLista = (accept: string): string[] =>
    Array.from(new Set(extensiones(accept).map((e) => e.replace(/^\./, "").toUpperCase())));

/** Agrega los archivos con extensión válida, uno por nombre (contra los ya elegidos y dentro del lote). */
export const agregarArchivos = (existentes: File[], lote: File[], accept: string) => {
    const exts = extensiones(accept);
    const combinados = [...existentes];
    const duplicados: string[] = [];
    const rechazados: string[] = [];
    for (const f of lote) {
        if (!exts.some((ext) => f.name.toLowerCase().endsWith(ext))) rechazados.push(f.name);
        else if (combinados.some((c) => c.name === f.name)) duplicados.push(f.name);
        else combinados.push(f);
    }
    return { combinados, duplicados, rechazados };
};

// ── Formato ─────────────────────────────────────────────────────

export const num = (n: number | null | undefined) => (n ?? 0).toLocaleString("es-EC");

export const fFecha = (v: string | null | undefined) => (v ? dayjs(v).format("DD/MM/YYYY") : "—");

export const fFechaHora = (v: string | null | undefined) => (v ? dayjs(v).format("DD/MM/YYYY HH:mm") : "—");
