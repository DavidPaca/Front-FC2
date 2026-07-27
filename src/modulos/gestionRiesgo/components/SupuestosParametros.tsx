import React from "react";
import { InputNumber } from "antd";
import { DollarOutlined, PercentageOutlined, SafetyOutlined, WarningOutlined, GlobalOutlined, EditOutlined, FunctionOutlined, ArrowUpOutlined, ArrowDownOutlined } from "@ant-design/icons";
import { AgenciaRiesgoDTO, GlobalParams, OverrideItem } from "../../../types/gestionRiesgo";

interface Props {
    agencias: AgenciaRiesgoDTO[];
    globals: GlobalParams;
    setGlobals: React.Dispatch<React.SetStateAction<GlobalParams>>;
    overrides: OverrideItem[];
    setOverrides: React.Dispatch<React.SetStateAction<OverrideItem[]>>;
}

// Formatea/parsea montos en USD con separador de miles dentro del InputNumber.
const moneyFormatter = (value: number | string | undefined): string =>
    value === undefined || value === null || value === "" ? "" : `$ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const moneyParser = (value: string | undefined): number => Number((value ?? "").replace(/\$\s?|,/g, ""));

// Formatea/parsea el campo de tasa como porcentaje (%).
const percentFormatter = (value: number | string | undefined): string =>
    value === undefined || value === null || value === "" ? "" : `${value}%`;
const percentParser = (value: string | undefined): number => Number((value ?? "").replace("%", ""));

const SupuestosParametros: React.FC<Props> = ({ agencias, globals, setGlobals, overrides, setOverrides }) => {
    const setGlobal = (key: keyof GlobalParams, value: number | null) => {
        setGlobals((prev) => ({ ...prev, [key]: value ?? 0 }));
    };

    const setOverride = (idx: number, key: keyof OverrideItem, value: number | null) => {
        setOverrides((prev) => {
            const next = [...prev];
            next[idx] = { ...next[idx], [key]: value === null || value === undefined ? null : value };
            return next;
        });
    };

    const ParamRow = ({ icon, iconClass, name, desc, unit, children }: { icon: React.ReactNode; iconClass: string; name: string; desc: string; unit: string; children: React.ReactNode }) => (
        <div className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-white focus-within:border-blue-400 transition-colors">
            <div className={`w-8 h-8 rounded-md flex items-center justify-center text-[13px] flex-shrink-0 ${iconClass}`}>{icon}</div>
            <div className="flex-1 min-w-0">
                <div className="text-[11px] font-medium text-slate-700">{name}</div>
                <div className="text-[9.5px] text-slate-400 leading-tight">{desc}</div>
            </div>
            {children}
            <div className="text-[10px] text-slate-400 w-9 text-right">{unit}</div>
        </div>
    );

    const FormulaStep = ({ step, formula, desc, formulaClass }: { step: string; formula: string; desc: string; formulaClass: string }) => (
        <div className="rounded-lg p-3" style={{ background: "#0d1520" }}>
            <div className="text-[9px] font-semibold uppercase tracking-wider mb-2" style={{ color: "#5a7090" }}>{step}</div>
            <div className={`font-mono text-[13px] leading-loose ${formulaClass}`}>{formula}</div>
            <div className="text-[9.5px] mt-1.5" style={{ color: "#5a7090" }}>{desc}</div>
        </div>
    );

    return (
        <div className="space-y-2">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
                {/* Parámetros globales */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                        <div className="w-6 h-6 rounded-md bg-emerald-50 flex items-center justify-center text-emerald-600 text-[11px]"><GlobalOutlined /></div>
                        <div>
                            <div className="text-[11px] font-bold text-slate-700">Parámetros Globales</div>
                            <div className="text-[9px] text-slate-400">Aplicados a todas las agencias salvo override individual</div>
                        </div>
                    </div>
                    <div className="p-3 space-y-2.5">
                        <ParamRow icon={<DollarOutlined />} iconClass="bg-emerald-50 text-emerald-600" name="b — Costo fijo por transferencia" desc="Costo operativo de cada traslado o inversión" unit="USD">
                            <InputNumber size="small" className="w-32 font-mono" min={0} step={1} value={globals.b} formatter={moneyFormatter} parser={moneyParser} onChange={(v) => setGlobal("b", v)} />
                        </ParamRow>
                        <ParamRow icon={<PercentageOutlined />} iconClass="bg-blue-50 text-blue-600" name="i — Tasa de interés diaria" desc="Costo de oportunidad del efectivo inmovilizado (anual ÷ 365)" unit="día">
                            <InputNumber size="small" className="w-28 font-mono" min={0.001} step={0.001} value={globals.i} formatter={percentFormatter} parser={percentParser} onChange={(v) => setGlobal("i", v)} />
                        </ParamRow>
                        <ParamRow icon={<SafetyOutlined />} iconClass="bg-amber-50 text-amber-600" name="L — Saldo mínimo global base" desc="Mínimo regulatorio / político antes de escalar por volatilidad" unit="USD">
                            <InputNumber size="small" className="w-32 font-mono" min={0} step={1000} value={globals.Lbase} formatter={moneyFormatter} parser={moneyParser} onChange={(v) => setGlobal("Lbase", v)} />
                        </ParamRow>
                        <ParamRow icon={<WarningOutlined />} iconClass="bg-red-50 text-red-500" name="Factor de escala L por volatilidad" desc="Multiplica L según σ² relativa de cada agencia (1.0 = sin escala)" unit="×">
                            <InputNumber size="small" className="w-28 font-mono" min={0.5} max={3} step={0.1} value={globals.scale} onChange={(v) => setGlobal("scale", v)} />
                        </ParamRow>

                        <div className="mt-2 p-3 bg-slate-50 rounded-lg text-[10px] text-slate-500 leading-relaxed">
                            <strong className="text-slate-700">Supuesto clave:</strong> El modelo Miller-Orr asume que los flujos diarios siguen una distribución
                            <em> aleatoria simétrica</em>. Los datos del período Ene–Mar 2026 muestran un coeficiente de asimetría de
                            <strong className="text-slate-700"> 0.14</strong>, lo que valida la aplicación del modelo.
                        </div>
                    </div>
                </div>

                {/* Overrides por agencia */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                        <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 text-[11px]"><EditOutlined /></div>
                        <div>
                            <div className="text-[11px] font-bold text-slate-700">Supuestos por Agencia</div>
                            <div className="text-[9px] text-slate-400">Override individual · Deje en blanco para usar global</div>
                        </div>
                    </div>
                    <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                        <table className="w-full text-[10px]">
                            <thead className="sticky top-0 bg-slate-50 z-10">
                                <tr className="text-[9px] uppercase tracking-wider text-slate-400">
                                    <th className="text-left font-semibold px-3 py-2">Agencia</th>
                                    <th className="text-right font-semibold px-3 py-2">σ² (varianza)</th>
                                    <th className="text-right font-semibold px-3 py-2">L mínimo (USD)</th>
                                    <th className="text-right font-semibold px-3 py-2">Override σ²</th>
                                </tr>
                            </thead>
                            <tbody>
                                {agencias.map((ag, i) => (
                                    <tr key={ag.agenciaID} className="border-t border-slate-50 hover:bg-slate-50/60">
                                        <td className="px-3 py-1.5 font-medium text-slate-700">{ag.nombre}</td>
                                        <td className="px-3 py-1.5 text-right font-mono text-slate-500">{ag.sig2.toLocaleString("es-EC")}</td>
                                        <td className="px-3 py-1.5 text-right">
                                            <InputNumber size="small" className="w-28 font-mono" placeholder="Global" value={overrides[i]?.L ?? null} formatter={moneyFormatter} parser={moneyParser} onChange={(v) => setOverride(i, "L", v)} />
                                        </td>
                                        <td className="px-3 py-1.5 text-right">
                                            <InputNumber size="small" className="w-28 font-mono" placeholder={String(ag.sig2)} value={overrides[i]?.sig2 ?? null} onChange={(v) => setOverride(i, "sig2", v)} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Referencia del modelo */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                    <div className="w-6 h-6 rounded-md flex items-center justify-center text-emerald-400 text-[11px]" style={{ background: "#0d1520" }}><FunctionOutlined /></div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-700">Referencia del Modelo Miller-Orr</div>
                        <div className="text-[9px] text-slate-400">Miller &amp; Orr (1966) — A Model of the Demand for Money by Firms</div>
                    </div>
                </div>
                <div className="p-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <FormulaStep step="Paso 1 — Spread" formula="Spread = 3 × (3bσ² / 4i)^⅓" desc="Amplitud del rango de operación óptimo" formulaClass="text-slate-300" />
                        <FormulaStep step="Paso 2 — Cupo Óptimo Z" formula="Z = L + Spread / 3" desc="Punto de retorno al agotar o superar límites" formulaClass="text-emerald-400" />
                        <FormulaStep step="Paso 3 — Cupo Máximo H" formula="H = L + Spread" desc="Si saldo ≥ H: invertir (H−Z) en valores" formulaClass="text-red-400" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-3">
                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                            <div className="text-[10px] font-semibold text-slate-700 mb-1"><ArrowUpOutlined className="text-amber-500" /> Acción si Saldo ≥ H</div>
                            <div className="text-[10px] text-slate-500 leading-relaxed">Transferir el excedente (Saldo − Z) a inversiones de corto plazo o a bóveda central. Se retorna al punto óptimo Z.</div>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                            <div className="text-[10px] font-semibold text-slate-700 mb-1"><ArrowDownOutlined className="text-red-500" /> Acción si Saldo ≤ L</div>
                            <div className="text-[10px] text-slate-500 leading-relaxed">Solicitar transferencia de fondos por (Z − Saldo) desde bóveda central o ETV. Se retorna al punto óptimo Z.</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SupuestosParametros;
