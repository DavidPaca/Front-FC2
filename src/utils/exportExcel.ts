import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

/////////// PALETA DE COLORES (alineada con la del sistema: Tailwind slate/blue) ///////////
const COLOR = {
    headerBg: "FF2563EB",   // blue-600 → encabezados
    headerText: "FFFFFFFF", // blanco
    titleText: "FF1E293B",  // slate-800
    subtitleText: "FF64748B", // slate-500
    zebraBg: "FFF8FAFC",    // slate-50 → filas pares
    border: "FFCBD5E1",     // slate-300
    dataText: "FF334155",   // slate-700
};

/////////// FORMATOS NUMÉRICOS ///////////
const NUM_FMT = {
    money: '"$"#,##0.00',
    number: "#,##0",
    date: "dd/mm/yyyy",
};

export type ExportFormat = "text" | "money" | "number" | "date";

export interface ExportColumn<T = any> {
    /** Texto del encabezado en el Excel */
    header: string;
    /** Campo del registro a leer (ignorado si se define "value") */
    key?: string;
    /** Transformación personalizada: útil para arrays, tags o fechas */
    value?: (record: T) => any;
    /** Tipo de dato → define alineación y formato numérico */
    format?: ExportFormat;
    /** Ancho fijo de la columna (por defecto se autoajusta) */
    width?: number;
}

export interface ExportExcelOptions<T = any> {
    /** Nombre del archivo, sin extensión. Se le añade la fecha automáticamente */
    fileName: string;
    /** Título que aparece en la primera fila del Excel */
    title: string;
    /** Nombre de la pestaña. Por defecto usa el título */
    sheetName?: string;
    columns: ExportColumn<T>[];
    data: T[];
}

/**
 * Genera y descarga un Excel con encabezados destacados, filas alternadas,
 * autofiltro y ancho de columnas automático.
 */
export async function exportToExcel<T extends Record<string, any>>({
    fileName,
    title,
    sheetName,
    columns,
    data,
}: ExportExcelOptions<T>): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Sistema Flujo de Caja";
    workbook.created = new Date();

    // El nombre de pestaña de Excel no admite : \ / ? * [ ] y tiene tope de 31 caracteres
    const safeSheetName = (sheetName || title).replace(/[:\\/?*[\]]/g, "").slice(0, 31);
    const sheet = workbook.addWorksheet(safeSheetName, {
        views: [{ state: "frozen", ySplit: 3 }], // Deja fijos el título y los encabezados al hacer scroll
    });

    const lastCol = columns.length;

    /////////// FILA 1 — TÍTULO ///////////
    sheet.mergeCells(1, 1, 1, lastCol);
    const titleCell = sheet.getCell(1, 1);
    titleCell.value = title;
    titleCell.font = { bold: true, size: 14, color: { argb: COLOR.titleText } };
    titleCell.alignment = { vertical: "middle", horizontal: "left" };
    sheet.getRow(1).height = 26;

    /////////// FILA 2 — SUBTÍTULO INFORMATIVO ///////////
    sheet.mergeCells(2, 1, 2, lastCol);
    const subtitleCell = sheet.getCell(2, 1);
    const generado = new Date().toLocaleString("es-EC");
    subtitleCell.value = `Generado: ${generado}  |  ${data.length} registro(s)`;
    subtitleCell.font = { size: 9, italic: true, color: { argb: COLOR.subtitleText } };
    subtitleCell.alignment = { vertical: "middle", horizontal: "left" };
    sheet.getRow(2).height = 16;

    /////////// FILA 3 — ENCABEZADOS ///////////
    const headerRow = sheet.getRow(3);
    headerRow.values = columns.map((c) => c.header);
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
        cell.font = { bold: true, size: 10, color: { argb: COLOR.headerText } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR.headerBg } };
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
        cell.border = {
            top: { style: "thin", color: { argb: COLOR.headerBg } },
            left: { style: "thin", color: { argb: COLOR.headerBg } },
            bottom: { style: "thin", color: { argb: COLOR.headerBg } },
            right: { style: "thin", color: { argb: COLOR.headerBg } },
        };
    });

    /////////// FILAS DE DATOS ///////////
    data.forEach((record, index) => {
        const values = columns.map((col) => {
            const raw = col.value ? col.value(record) : col.key ? record[col.key] : "";
            return raw === null || raw === undefined ? "" : raw;
        });

        const row = sheet.addRow(values);
        const esPar = index % 2 === 1;

        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            const col = columns[colNumber - 1];
            cell.font = { size: 10, color: { argb: COLOR.dataText } };
            cell.border = {
                top: { style: "thin", color: { argb: COLOR.border } },
                left: { style: "thin", color: { argb: COLOR.border } },
                bottom: { style: "thin", color: { argb: COLOR.border } },
                right: { style: "thin", color: { argb: COLOR.border } },
            };

            // Sombreado alterno para facilitar la lectura horizontal
            if (esPar) {
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR.zebraBg } };
            }

            switch (col?.format) {
                case "money":
                    cell.numFmt = NUM_FMT.money;
                    cell.alignment = { vertical: "middle", horizontal: "right" };
                    break;
                case "number":
                    cell.numFmt = NUM_FMT.number;
                    cell.alignment = { vertical: "middle", horizontal: "right" };
                    break;
                case "date":
                    cell.numFmt = NUM_FMT.date;
                    cell.alignment = { vertical: "middle", horizontal: "center" };
                    break;
                default:
                    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
            }
        });
    });

    /////////// AUTOFILTRO SOBRE LOS ENCABEZADOS ///////////
    sheet.autoFilter = {
        from: { row: 3, column: 1 },
        to: { row: 3, column: lastCol },
    };

    /////////// ANCHO DE COLUMNAS (fijo si se indicó, autoajustado si no) ///////////
    columns.forEach((col, i) => {
        const sheetCol = sheet.getColumn(i + 1);

        if (col.width) {
            sheetCol.width = col.width;
            return;
        }

        let maxLen = col.header.length;
        sheetCol.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
            if (rowNumber <= 2) return; // Ignoramos título y subtítulo para no inflar el ancho
            const len = String(cell.value ?? "").length;
            if (len > maxLen) maxLen = len;
        });
        sheetCol.width = Math.min(Math.max(maxLen + 4, 12), 45);
    });

    /////////// DESCARGA ///////////
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const fecha = new Date().toISOString().slice(0, 10);
    saveAs(blob, `${fileName}_${fecha}.xlsx`);
}

/////////// HELPERS REUTILIZABLES PARA CAMPOS COMUNES DEL SISTEMA ///////////

/** Convierte el estado "V"/"I" del backend en texto legible */
export const estadoTexto = (estado?: string) => (estado === "V" ? "Activo" : "Inactivo");

/** Normaliza una fecha (string o Date) al formato dd/mm/yyyy */
export const fechaTexto = (valor?: string | Date) => {
    if (!valor) return "";
    const soloFecha = typeof valor === "string" ? valor.split(" ")[0].split("T")[0] : valor;
    const fecha = soloFecha instanceof Date ? soloFecha : new Date(`${soloFecha}T00:00:00`);
    return isNaN(fecha.getTime()) ? String(valor) : fecha.toLocaleDateString("es-EC");
};
