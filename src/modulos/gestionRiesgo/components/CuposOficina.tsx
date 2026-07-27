import React, { useMemo, useState } from "react";
import { InputNumber, Button, Tag } from "antd";
import { SaveOutlined, FileExcelOutlined, SlidersOutlined, SwapOutlined, CheckCircleOutlined, ArrowRightOutlined, ArrowUpOutlined } from "@ant-design/icons";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { MoResult, RiskStatus } from "../../../types/gestionRiesgo";
import { fUSD, fP } from "../utils/millerOrr";

// Formatea/parsea montos en USD con separador de miles dentro del InputNumber.
const moneyFormatter = (value: number | string | undefined): string =>
    value === undefined || value === null || value === "" ? "" : `$ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const moneyParser = (value: string | undefined): number => Number((value ?? "").replace(/\$\s?|,/g, ""));

interface Props {
    moResults: MoResult[];
    onBalanceChange: (idx: number, value: number) => void;
    onGuardar: () => void;
}

const STATUS_INFO: Record<RiskStatus, { cls: string; txt: string }> = {
    ok: { cls: "bg-emerald-50 text-emerald-600", txt: "En rango" },
    over: { cls: "bg-amber-50 text-amber-600", txt: "Sobre máximo" },
    "warn-high": { cls: "bg-amber-50 text-amber-600", txt: "Cerca del máximo" },
    under: { cls: "bg-red-50 text-red-500", txt: "Bajo mínimo" },
    critical: { cls: "bg-red-100 text-red-700", txt: "Crítico" },
};

const CuposOficina: React.FC<Props> = ({ moResults, onBalanceChange, onGuardar }) => {
    const [isExporting, setIsExporting] = useState(false);

    const totals = useMemo(() => {
        let bal = 0, z = 0, l = 0, h = 0, deficit = 0;
        moResults.forEach((r) => {
            bal += r.bal; z += r.mo.Z; l += r.mo.L; h += r.mo.H;
            if (r.bal < r.mo.L) deficit++;
        });
        return { bal, z, l, h, deficit, brecha: bal - z, efic: z ? (bal / z) * 100 : 0 };
    }, [moResults]);

    const redistrib = useMemo(() => {
        const excedentes = moResults.filter((r) => r.bal > r.mo.H).sort((a, b) => (b.bal - b.mo.Z) - (a.bal - a.mo.Z));
        const deficits = moResults.filter((r) => r.bal < r.mo.L).sort((a, b) => (a.mo.Z - a.bal) - (b.mo.Z - b.bal));
        return { excedentes, deficits };
    }, [moResults]);

    const actionText = (r: MoResult): string => {
        switch (r.status) {
            case "over": return `Invertir ${fUSD(r.bal - r.mo.Z)} → Z`;
            case "warn-high": return "Monitorear";
            case "under": return `Transferir ${fUSD(r.mo.Z - r.bal)} → Z`;
            case "critical": return `URGENTE: +${fUSD(r.mo.Z - r.bal)}`;
            default: return "Sin acción";
        }
    };

    const fillColor = (s: RiskStatus) => (s === "ok" ? "#10b981" : s === "over" || s === "warn-high" ? "#f59e0b" : "#ef4444");

    const handleExport = async () => {
        if (!moResults.length) return;
        setIsExporting(true);
        try {
            const wb = new ExcelJS.Workbook();
            wb.creator = "Sistema Flujo de Caja";
            wb.created = new Date();
            const sheet = wb.addWorksheet("Cupos Miller-Orr");
            const headers = ["Oficina", "Saldo Actual", "σ² Varianza", "L Mínimo", "Z Óptimo", "H Máximo", "Estado", "Acción recomendada"];
            const headerRow = sheet.addRow(headers);
            headerRow.eachCell((cell) => {
                cell.font = { bold: true, size: 10, color: { argb: "FF1E293B" } };
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
                cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
            });
            const MONEY_COLS = [2, 4, 5, 6]; // Saldo Actual, L, Z, H (1-indexed en ExcelJS)
            moResults.forEach((r) => {
                const row = sheet.addRow([r.nombre, r.bal, r.sig2, Math.round(r.mo.L), Math.round(r.mo.Z), Math.round(r.mo.H), STATUS_INFO[r.status].txt, actionText(r)]);
                MONEY_COLS.forEach((c) => { row.getCell(c).numFmt = '"$"#,##0'; });
            });
            const totalRow = sheet.addRow(["TOTAL COOPERATIVA", totals.bal, "", Math.round(totals.l), Math.round(totals.z), Math.round(totals.h), "", ""]);
            MONEY_COLS.forEach((c) => { totalRow.getCell(c).numFmt = '"$"#,##0'; });
            sheet.columns.forEach((col) => {
                let maxLen = 12;
                (col as ExcelJS.Column).eachCell({ includeEmpty: false }, (cell) => {
                    const len = String(cell.value ?? "").length;
                    if (len > maxLen) maxLen = len;
                });
                col.width = Math.min(maxLen + 4, 30);
            });
            const buffer = await wb.xlsx.writeBuffer();
            saveAs(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "Cupos_Miller_Orr.xlsx");
        } catch (e) {
            console.error("Error al exportar cupos:", e);
        } finally {
            setIsExporting(false);
        }
    };

    const KPI = ({ label, value, sub, border, valueClass }: { label: string; value: string; sub: string; border: string; valueClass?: string }) => (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-2 flex flex-col gap-0.5" style={{ borderTop: `3px solid ${border}` }}>
            <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
            <div className={`text-[15px] font-mono font-medium tracking-tight ${valueClass || "text-slate-800"}`}>{value}</div>
            <div className="text-[9px] text-slate-400">{sub}</div>
        </div>
    );

    return (
        <div className="space-y-2">
            {/* Toolbar — el recálculo es en vivo; guardar es una acción explícita */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-2 rounded-xl border border-slate-200">
                <Button type="primary" size="small" icon={<SaveOutlined />} className="bg-blue-600 rounded-lg text-[10px]" onClick={onGuardar}>
                    Guardar cálculos
                </Button>
                <Button size="small" icon={<FileExcelOutlined />} loading={isExporting} className="rounded-lg text-[10px]" onClick={handleExport}>
                    Exportar tabla
                </Button>
                <span className="text-[9.5px] text-slate-400 ml-1">Los cupos se recalculan en vivo al editar los saldos.</span>
            </div>

            {/* KPIs resumen */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-1.5">
                <KPI label="Liquidez total requerida" value={fUSD(totals.z)} sub="Σ cupo óptimo Z" border="#10b981" />
                <KPI label="Liquidez total disponible" value={fUSD(totals.bal)} sub="Σ saldos actuales" border="#3b82f6" />
                <KPI label="Brecha total" value={fUSD(totals.brecha, true)} sub="Disponible − Requerido" border={totals.brecha >= 0 ? "#10b981" : "#ef4444"} valueClass={totals.brecha >= 0 ? "text-emerald-600" : "text-red-500"} />
                <KPI label="Agencias con déficit" value={`${totals.deficit} / ${moResults.length}`} sub="Saldo < L crítico" border="#f59e0b" />
                <KPI label="Eficiencia de cupos" value={fP(totals.efic)} sub="Saldo / Z promedio" border="#3b82f6" />
            </div>

            {/* Tabla de cupos */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                    <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 text-[11px]"><SlidersOutlined /></div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-700">Cupos de Liquidez por Oficina — Miller-Orr</div>
                        <div className="text-[9px] text-slate-400">Edite el saldo actual para recalcular en vivo</div>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-[10px]">
                        <thead className="bg-slate-50">
                            <tr className="text-[9px] uppercase tracking-wider text-slate-400">
                                <th className="text-left font-semibold px-3 py-2">Oficina</th>
                                <th className="text-right font-semibold px-3 py-2">Saldo Actual</th>
                                <th className="text-right font-semibold px-3 py-2">σ² Varianza</th>
                                <th className="text-right font-semibold px-3 py-2 text-amber-600">L — Mínimo</th>
                                <th className="text-right font-semibold px-3 py-2 text-emerald-600">Z — Óptimo</th>
                                <th className="text-right font-semibold px-3 py-2 text-red-500">H — Máximo</th>
                                <th className="text-left font-semibold px-3 py-2 min-w-[160px]">Posición</th>
                                <th className="text-left font-semibold px-3 py-2">Estado</th>
                                <th className="text-left font-semibold px-3 py-2">Acción recomendada</th>
                            </tr>
                        </thead>
                        <tbody>
                            {moResults.map((r, i) => {
                                const maxVal = r.mo.H * 1.1 || 1;
                                const balPct = Math.min((r.bal / maxVal) * 100, 100);
                                const lPct = (r.mo.L / maxVal) * 100;
                                const zPct = (r.mo.Z / maxVal) * 100;
                                const hPct = Math.min((r.mo.H / maxVal) * 100, 100);
                                const info = STATUS_INFO[r.status];
                                return (
                                    <tr key={r.agenciaID} className="border-t border-slate-50 hover:bg-slate-50/60">
                                        <td className="px-3 py-1.5 font-medium text-slate-700">{r.nombre}</td>
                                        <td className="px-3 py-1.5 text-right">
                                            <InputNumber size="small" className="w-28 font-mono" min={0} value={Math.round(r.bal)} formatter={moneyFormatter} parser={moneyParser} onChange={(v) => onBalanceChange(i, v ?? 0)} />
                                        </td>
                                        <td className="px-3 py-1.5 text-right font-mono text-slate-400">{r.sig2.toLocaleString("es-EC")}</td>
                                        <td className="px-3 py-1.5 text-right font-mono font-semibold text-amber-600">{fUSD(r.mo.L)}</td>
                                        <td className="px-3 py-1.5 text-right font-mono font-bold text-emerald-600">{fUSD(r.mo.Z)}</td>
                                        <td className="px-3 py-1.5 text-right font-mono font-semibold text-red-500">{fUSD(r.mo.H)}</td>
                                        <td className="px-3 py-1.5">
                                            <div className="relative h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                                <div className="absolute top-0 bottom-0 bg-emerald-500/20" style={{ left: `${lPct}%`, width: `${Math.max(hPct - lPct, 0)}%` }} />
                                                <div className="absolute top-0 bottom-0 left-0 rounded-full" style={{ width: `${balPct}%`, background: fillColor(r.status) }} />
                                                <div className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-amber-500" style={{ left: `${lPct}%` }} />
                                                <div className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-emerald-600" style={{ left: `${zPct}%` }} />
                                                <div className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-red-500/60" style={{ left: `${Math.min(hPct, 99)}%` }} />
                                            </div>
                                        </td>
                                        <td className="px-3 py-1.5"><Tag className={`text-[10px] rounded-lg font-semibold px-2 py-0.5 border-none ${info.cls}`}>{info.txt}</Tag></td>
                                        <td className="px-3 py-1.5 text-[10px] text-slate-500">{actionText(r)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr className="border-t-2 border-slate-200 bg-slate-100 font-bold text-[10px]">
                                <td className="px-3 py-2 text-slate-700">TOTAL COOPERATIVA</td>
                                <td className="px-3 py-2 text-right font-mono text-slate-700">{fUSD(totals.bal)}</td>
                                <td className="px-3 py-2" />
                                <td className="px-3 py-2 text-right font-mono text-amber-600">{fUSD(totals.l)}</td>
                                <td className="px-3 py-2 text-right font-mono text-emerald-600">{fUSD(totals.z)}</td>
                                <td className="px-3 py-2 text-right font-mono text-red-500">{fUSD(totals.h)}</td>
                                <td className="px-3 py-2" colSpan={2} />
                                <td className={`px-3 py-2 font-mono ${totals.brecha >= 0 ? "text-emerald-600" : "text-red-500"}`}>{fUSD(totals.brecha, true)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {/* Redistribución */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                    <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 text-[11px]"><SwapOutlined /></div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-700">Propuesta de Redistribución</div>
                        <div className="text-[9px] text-slate-400">Movimientos sugeridos para optimizar la liquidez cooperativa</div>
                    </div>
                </div>
                <div className="p-3 space-y-2">
                    {!redistrib.excedentes.length && !redistrib.deficits.length && (
                        <div className="text-center py-4 text-slate-400 text-[11px]">
                            <CheckCircleOutlined className="text-emerald-500 mr-1.5" />
                            Todas las agencias están dentro del rango óptimo. Sin redistribución necesaria.
                        </div>
                    )}
                    {redistrib.deficits.map((ag) => {
                        const need = ag.mo.Z - ag.bal;
                        const src = redistrib.excedentes[0] ? redistrib.excedentes[0].nombre : "Bóveda Central";
                        return (
                            <div key={`def-${ag.agenciaID}`} className="flex items-center gap-3 p-2.5 rounded-lg border border-amber-200 bg-amber-50/50">
                                <ArrowRightOutlined className="text-amber-500 text-[12px]" />
                                <div className="flex-1 text-[11px]"><strong>{src}</strong> → <strong>{ag.nombre}</strong></div>
                                <div className="font-mono text-[11px] font-semibold text-red-500">{fUSD(need)}</div>
                                <Tag className="text-[10px] rounded-lg font-semibold px-2 py-0.5 border-none bg-amber-50 text-amber-600">Transferir</Tag>
                            </div>
                        );
                    })}
                    {redistrib.excedentes.map((ag) => {
                        const exc = ag.bal - ag.mo.Z;
                        return (
                            <div key={`exc-${ag.agenciaID}`} className="flex items-center gap-3 p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/50">
                                <ArrowUpOutlined className="text-emerald-500 text-[12px]" />
                                <div className="flex-1 text-[11px]"><strong>{ag.nombre}</strong> → Inversiones / Bóveda Central</div>
                                <div className="font-mono text-[11px] font-semibold text-emerald-600">{fUSD(exc)}</div>
                                <Tag className="text-[10px] rounded-lg font-semibold px-2 py-0.5 border-none bg-emerald-50 text-emerald-600">Invertir</Tag>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default CuposOficina;
