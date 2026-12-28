import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { jwtDecode } from "jwt-decode";
import { DashboardResponseDTO, Fuente } from "../../../types/dashboard";
import { BacktestRubroVM } from "../../../types/flujoCajaOperativoEstadistico";
import { conf, intervalo } from "../../reportes/flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import { HORIZONTES_DASHBOARD } from "../../../services/dashboardService";
import { fechaDMA } from "./formato";

// ════════════════════════════════════════════════════════════════
// Informe Excel del Dashboard Gerencial.
//
// Las hojas se describen una sola vez (`HojaInforme`) y de esa misma
// definición salen la vista previa del modal y el archivo .xlsx: lo que
// el usuario previsualiza es exactamente lo que descarga. Solo contiene
// datos reales del sistema; una hoja sin fuente lleva «Sin datos».
// ════════════════════════════════════════════════════════════════

export type FormatoCelda = "texto" | "usd" | "porcentaje" | "fecha" | "entero";

export interface ColumnaHoja {
    titulo: string;
    ancho: number;
    formato?: FormatoCelda;
}

export type Celda = string | number | null;

export interface HojaInforme {
    nombre: string;
    titulo: string;
    columnas: ColumnaHoja[];
    filas: Celda[][];
    /** true cuando la fuente no tiene datos: la hoja solo lleva el motivo. */
    sinDatos?: boolean;
}

export interface MetaInforme {
    referencia: string;
    generado: Date;
    usuario: string;
    nombreBase: string;
}

const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

const dosDigitos = (n: number) => String(n).padStart(2, "0");

export const fechaHora = (d: Date) =>
    `${dosDigitos(d.getDate())}/${dosDigitos(d.getMonth() + 1)}/${d.getFullYear()} ${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`;

export const etiquetaHorizonte = (d: DashboardResponseDTO) =>
    HORIZONTES_DASHBOARD.find((h) => h.value === d.horizonte)?.label ?? d.horizonte;

/** Nombre del usuario de la sesión SSO (cookie authToken), si se puede leer. */
const usuarioSesion = (): string => {
    const token = document.cookie
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith("authToken="))
        ?.replace("authToken=", "");
    if (!token) return "Usuario del SSO";
    try {
        const claims = jwtDecode<Record<string, unknown>>(token);
        const nombre = ["name", "unique_name", "given_name", "nombreUsuario", "sub"]
            .map((k) => claims[k])
            .find((v) => typeof v === "string" && v.trim() !== "");
        return (nombre as string) ?? "Usuario del SSO";
    } catch {
        return "Usuario del SSO";
    }
};

/** Referencia, fecha de generación y nombre de archivo (sin extensión) del informe. */
export const crearMetaInforme = (d: DashboardResponseDTO): MetaInforme => {
    const generado = new Date();
    const fecha = d.periodo.fecha;
    const mes = MESES[Number(fecha.slice(5, 7)) - 1];
    const hora = `${dosDigitos(generado.getHours())}${dosDigitos(generado.getMinutes())}`;
    return {
        referencia: `INF-FC-${fecha}`,
        generado,
        usuario: usuarioSesion(),
        nombreBase: `Informe_Gerencial_FC_${mes}${fecha.slice(0, 4)}_${etiquetaHorizonte(d).toUpperCase()}_${fecha}_${hora}`,
    };
};

/** Hoja de una fuente: sus filas, o una sola fila «Sin datos» con el motivo. */
const hojaDe = <T,>(fuente: Fuente<T[]>, base: Omit<HojaInforme, "filas" | "sinDatos">, filas: (datos: T[]) => Celda[][]): HojaInforme =>
    fuente.datos
        ? { ...base, filas: filas(fuente.datos) }
        : { ...base, sinDatos: true, filas: [["Sin datos", fuente.motivo ?? "La fuente no devolvió información."]] };

export const construirHojas = (d: DashboardResponseDTO, meta: MetaInforme): HojaInforme[] => {
    const p = d.proyeccion.datos;
    const h = d.horizonte;
    const deProyeccion = <T,>(lista: T[]): Fuente<T[]> => (p ? { datos: lista } : { datos: null, motivo: d.proyeccion.motivo });

    // Saldo acumulado mes a mes a partir de la senda agregada.
    let acumulado = p?.totales.saldoInicial ?? 0;
    const mensual = p
        ? p.senda.meses.map((mes, i) => {
              acumulado += p.senda.senda[i];
              return { mes, neto: p.senda.senda[i], lo: p.senda.lo[i], hi: p.senda.hi[i], saldo: acumulado };
          })
        : [];

    const backtest: Fuente<BacktestRubroVM[]> = p?.backtest
        ? { datos: p.backtest.orden }
        : { datos: null, motivo: p ? "El período no tiene cierre real cargado para contrastar la proyección." : d.proyeccion.motivo };

    return [
        {
            nombre: "Parámetros",
            titulo: "Configuración y parámetros del informe gerencial",
            columnas: [
                { titulo: "Parámetro", ancho: 30 },
                { titulo: "Valor configurado", ancho: 40 },
                { titulo: "Descripción / observación", ancho: 70 },
            ],
            filas: [
                ["Período proyectado", d.periodo.etiqueta, `Fin de mes ${fechaDMA(d.periodo.fecha)}`],
                ["Corte contable", p?.proyeccion.corte ?? "Sin datos", p ? `${p.proyeccion.nCortes} cortes usados por el modelo` : d.proyeccion.motivo ?? ""],
                ["Horizonte", etiquetaHorizonte(d), p ? p.proyeccion.etiquetas[h] : ""],
                ["Moneda", "USD ($)", "Dólares de los Estados Unidos de América"],
                ["Modelo", "Flujo de Caja Operativo Estadístico", p?.proyeccion.degradacion.nota ?? ""],
                ["Fuentes", "ProyeccionFCO · Agencia · Boveda · BovedaTransportadora · Feriado", "Datos reales del sistema; nada se completa con valores simulados"],
                ["Referencia del informe", meta.referencia, "Identificador del período"],
                ["Fecha y hora de generación", fechaHora(meta.generado), "Momento de la exportación"],
                ["Usuario responsable", meta.usuario, "Sesión que generó el informe"],
            ],
        },
        {
            nombre: "KPIs",
            titulo: "Indicadores clave del flujo de caja",
            columnas: [
                { titulo: "Indicador", ancho: 28 },
                { titulo: "Valor", ancho: 20 },
                { titulo: "Detalle", ancho: 44 },
                { titulo: "Variación", ancho: 30 },
                { titulo: "Definición", ancho: 80 },
            ],
            filas: d.kpis.map((k) => [k.titulo, k.valor ?? "Sin datos", k.detalle, k.variacion ?? "", k.ayuda]),
        },
        {
            nombre: "Alertas",
            titulo: "Alertas para el comité de liquidez",
            columnas: [
                { titulo: "Nivel", ancho: 14 },
                { titulo: "Alerta", ancho: 55 },
                { titulo: "Cifra", ancho: 45 },
                { titulo: "Descripción", ancho: 90 },
            ],
            filas: d.alertas.length
                ? d.alertas.map((a) => [a.nivel === "critico" ? "Crítico" : "Advertencia", a.titulo, a.etiqueta, a.descripcion])
                : [["—", "Sin alertas activas", "", ""]],
        },
        hojaDe(
            deProyeccion(mensual),
            {
                nombre: "Saldo proyectado",
                titulo: "Saldo y flujo neto proyectado por mes",
                columnas: [
                    { titulo: "Mes", ancho: 12 },
                    { titulo: "Flujo neto", ancho: 18, formato: "usd" },
                    { titulo: "Límite inferior 80%", ancho: 20, formato: "usd" },
                    { titulo: "Límite superior 80%", ancho: 20, formato: "usd" },
                    { titulo: "Saldo acumulado", ancho: 20, formato: "usd" },
                ],
            },
            (filas) => [["Corte", null, null, null, p!.totales.saldoInicial], ...filas.map((m) => [m.mes, m.neto, m.lo, m.hi, m.saldo] as Celda[])]
        ),
        hojaDe(
            deProyeccion(p?.proyeccion.rubros ?? []),
            {
                nombre: "Rubros",
                titulo: `Rubros proyectados — ${p ? p.proyeccion.etiquetas[h] : "sin datos"}`,
                columnas: [
                    { titulo: "Rubro", ancho: 40 },
                    { titulo: "Tipo", ancho: 10 },
                    { titulo: "Cuentas", ancho: 14 },
                    { titulo: "Modelo", ancho: 16 },
                    { titulo: "Confianza", ancho: 12 },
                    { titulo: "Último real", ancho: 18, formato: "usd" },
                    { titulo: "Proyección", ancho: 18, formato: "usd" },
                    { titulo: "Límite inferior 80%", ancho: 20, formato: "usd" },
                    { titulo: "Límite superior 80%", ancho: 20, formato: "usd" },
                ],
            },
            (rubros) =>
                rubros.map((r) => {
                    const v = intervalo(r, h);
                    return [r.rubro, r.tipo === "E" ? "Entrada" : "Salida", r.cuentas, r.modelo, conf(r).nivel, r.ultimoReal, v.proyeccion, v.lo80, v.hi80];
                })
        ),
        hojaDe(
            backtest,
            {
                nombre: "Backtesting",
                titulo: "Backtesting — proyectado vs. real por rubro",
                columnas: [
                    { titulo: "Rubro", ancho: 40 },
                    { titulo: "Tipo", ancho: 10 },
                    { titulo: "Proyectado", ancho: 18, formato: "usd" },
                    { titulo: "Real", ancho: 18, formato: "usd" },
                    { titulo: "Error", ancho: 18, formato: "usd" },
                    { titulo: "Dentro banda 80%", ancho: 18 },
                    { titulo: "% del error total", ancho: 18, formato: "porcentaje" },
                ],
            },
            (rubros) => rubros.map((r) => [r.rubro, r.tipo === "E" ? "Entrada" : "Salida", r.proyeccion, r.real, r.error, r.dentro ? "Sí" : "No", r.pct / 100])
        ),
        hojaDe(
            d.agencias,
            {
                nombre: "Agencias",
                titulo: "Agencias registradas",
                columnas: [
                    { titulo: "Agencia", ancho: 30 },
                    { titulo: "Código SEPS", ancho: 14 },
                    { titulo: "Provincia", ancho: 18 },
                    { titulo: "Cantón", ancho: 18 },
                    { titulo: "Dirección", ancho: 36 },
                    { titulo: "Responsable", ancho: 22 },
                    { titulo: "Bóvedas", ancho: 10 },
                ],
            },
            (agencias) => agencias.map((a) => [a.nombre, a.codigoSEPS, a.provinciaNombre, a.cantonNombre, a.direccion, a.responsable, String(a.numeroBovedas)])
        ),
        hojaDe(
            d.bovedas,
            {
                nombre: "Bóvedas",
                titulo: "Bóvedas y cupos de efectivo",
                columnas: [
                    { titulo: "Código", ancho: 12 },
                    { titulo: "Agencia", ancho: 30 },
                    { titulo: "Responsable", ancho: 36 },
                    { titulo: "Límite inferior", ancho: 18, formato: "usd" },
                    { titulo: "Saldo óptimo", ancho: 18, formato: "usd" },
                    { titulo: "Límite superior", ancho: 18, formato: "usd" },
                ],
            },
            (bovedas) => bovedas.map((b) => [b.codigo, b.agenciaNombre, b.responsableNombre, b.limiteInferior, b.saldoOptimo, b.limiteSuperior])
        ),
        hojaDe(
            d.bovedasTransportadora,
            {
                nombre: "Bóvedas transportadoras",
                titulo: "Bóvedas transportadoras",
                columnas: [
                    { titulo: "Código", ancho: 12 },
                    { titulo: "Agencia", ancho: 30 },
                    { titulo: "Transportadora", ancho: 24 },
                    { titulo: "Frecuencia", ancho: 18 },
                    { titulo: "Cupo inferior", ancho: 18, formato: "usd" },
                    { titulo: "Cupo superior", ancho: 18, formato: "usd" },
                ],
            },
            (lista) => lista.map((b) => [b.codigo, b.agenciaNombre, b.transportadoraNombre, b.frecuenciaTrasladoNombre, b.cupoInferior, b.cupoSuperior])
        ),
        hojaDe(
            d.feriados,
            {
                nombre: "Feriados",
                titulo: "Feriados registrados",
                columnas: [
                    { titulo: "Fecha", ancho: 14, formato: "fecha" },
                    { titulo: "Alcance", ancho: 12 },
                    { titulo: "Descripción", ancho: 50 },
                    { titulo: "Agencias", ancho: 60 },
                ],
            },
            (feriados) =>
                [...feriados]
                    .sort((a, b) => a.fecha.localeCompare(b.fecha))
                    .map((f) => [fechaDMA(f.fecha), f.esNacional ? "Nacional" : "Local", f.descripcion, f.agencias?.map((a) => a.nombre).join(", ") || "Todas"])
        ),
    ];
};

/** Texto de una celda tal como se ve en la vista previa. */
export const textoCelda = (valor: Celda, formato?: FormatoCelda): string => {
    if (valor === null || valor === "") return "";
    if (typeof valor === "string") return valor;
    if (formato === "usd") return `${valor < 0 ? "-" : ""}$${Math.round(Math.abs(valor)).toLocaleString("en-US")}`;
    if (formato === "porcentaje") return `${(valor * 100).toFixed(1)}%`;
    return Math.round(valor).toLocaleString("en-US");
};

const NUM_FMT: Partial<Record<FormatoCelda, string>> = {
    usd: '"$"#,##0;[Red]-"$"#,##0',
    porcentaje: "0.0%",
    entero: "#,##0",
};

const BORDE: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFE2E8F0" } },
    bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
    left: { style: "thin", color: { argb: "FFE2E8F0" } },
    right: { style: "thin", color: { argb: "FFE2E8F0" } },
};

export const descargarExcel = async (hojas: HojaInforme[], meta: MetaInforme) => {
    const libro = new ExcelJS.Workbook();
    libro.creator = meta.usuario;
    libro.created = meta.generado;

    hojas.forEach((h) => {
        // Excel limita el nombre de la hoja a 31 caracteres.
        const hoja = libro.addWorksheet(h.nombre.slice(0, 31), { views: [{ state: "frozen", ySplit: 2 }] });
        hoja.columns = h.columnas.map((c) => ({ width: c.ancho }));

        const titulo = hoja.addRow([h.titulo.toUpperCase()]);
        hoja.mergeCells(1, 1, 1, h.columnas.length);
        titulo.height = 24;
        titulo.getCell(1).font = { bold: true, color: { argb: "FFFFFFFF" }, size: 12 };
        titulo.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
        titulo.getCell(1).alignment = { vertical: "middle" };

        const encabezado = hoja.addRow(h.columnas.map((c) => c.titulo.toUpperCase()));
        encabezado.eachCell((c) => {
            c.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E40AF" } };
            c.border = BORDE;
        });

        h.filas.forEach((fila) => {
            const r = hoja.addRow(fila);
            if (h.sinDatos) {
                r.getCell(1).font = { bold: true, color: { argb: "FF94A3B8" } };
                r.getCell(2).font = { italic: true, color: { argb: "FF64748B" } };
                return;
            }
            r.eachCell({ includeEmpty: true }, (c, i) => {
                const formato = h.columnas[i - 1]?.formato;
                if (formato && NUM_FMT[formato]) c.numFmt = NUM_FMT[formato]!;
                c.border = BORDE;
            });
        });
    });

    const buffer = await libro.xlsx.writeBuffer();
    saveAs(
        new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
        `${meta.nombreBase}.xlsx`
    );
};
