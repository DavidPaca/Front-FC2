import React, { useMemo } from "react";
import { Tag } from "antd";
import { AppstoreOutlined, AreaChartOutlined, WarningOutlined, ExperimentOutlined, TableOutlined, ExclamationCircleOutlined, ArrowUpOutlined, DashboardOutlined } from "@ant-design/icons";
import { AgenciaRiesgoDTO, MoResult, RiskStatus, StressScenario } from "../../../types/gestionRiesgo";
import { fUSD, fP } from "../utils/millerOrr";

interface Props {
    agencias: AgenciaRiesgoDTO[];
    moResults: MoResult[];
}

const RADIUS = 32;
const CIRC = 2 * Math.PI * RADIUS;

const HEAT_COLORS: Record<RiskStatus, { bg: string; fg: string }> = {
    ok: { bg: "rgba(16,185,129,0.12)", fg: "#047857" },
    "warn-high": { bg: "rgba(245,158,11,0.15)", fg: "#b45309" },
    over: { bg: "rgba(245,158,11,0.20)", fg: "#b45309" },
    under: { bg: "rgba(239,68,68,0.12)", fg: "#b91c1c" },
    critical: { bg: "#fde8e8", fg: "#c0392b" },
};

const RISK_TXT: Record<RiskStatus, string> = { ok: "Bajo", over: "Medio", "warn-high": "Medio", under: "Alto", critical: "Crítico" };
const RISK_CLS: Record<RiskStatus, string> = {
    ok: "bg-emerald-50 text-emerald-600",
    over: "bg-amber-50 text-amber-600",
    "warn-high": "bg-amber-50 text-amber-600",
    under: "bg-red-50 text-red-500",
    critical: "bg-red-100 text-red-700",
};

const SCENARIOS: StressScenario[] = [
    { title: "Escenario Base", desc: "Condiciones actuales de mercado", shock: 0, color: "#10b981" },
    { title: "Retiro Masivo −20%", desc: "Retiro súbito del 20% de depósitos a la vista en un día", shock: -0.2, color: "#f59e0b" },
    { title: "Corte de Liquidez −40%", desc: "Crisis sistémica: caída del 40% en saldos disponibles", shock: -0.4, color: "#ef4444" },
    { title: "Escenario Severo −60%", desc: "Escenario extremo para prueba de estrés regulatoria", shock: -0.6, color: "#c0392b" },
];

const ExposicionRiesgo: React.FC<Props> = ({ agencias, moResults }) => {
    const total = moResults.length;
    const ok = useMemo(() => moResults.filter((r) => r.status === "ok").length, [moResults]);
    const okPct = total ? ok / total : 0;
    const riskPct = 1 - okPct;

    const totalBal = useMemo(() => moResults.reduce((a, r) => a + r.bal, 0), [moResults]);
    const totalZ = useMemo(() => moResults.reduce((a, r) => a + r.mo.Z, 0), [moResults]);
    const underCount = useMemo(() => moResults.filter((r) => r.status === "under" || r.status === "critical").length, [moResults]);
    const overCount = useMemo(() => moResults.filter((r) => r.status === "over" || r.status === "warn-high").length, [moResults]);

    const metrics = useMemo(() => {
        const totalShortfall = moResults.filter((r) => r.bal < r.mo.L).reduce((a, r) => a + (r.mo.Z - r.bal), 0);
        const totalExcess = moResults.filter((r) => r.bal > r.mo.H).reduce((a, r) => a + (r.bal - r.mo.Z), 0);
        const avgUtil = total ? (moResults.reduce((a, r) => a + r.bal / (r.mo.Z || 1), 0) / total) * 100 : 0;
        const var95 = Math.sqrt(agencias.reduce((a, ag) => a + ag.sig2, 0)) * 1.645;
        return [
            { label: "Déficit total (agencias bajo L)", val: fUSD(totalShortfall), color: "text-red-500", icon: <WarningOutlined /> },
            { label: "Excedente total (agencias sobre H)", val: fUSD(totalExcess), color: "text-amber-500", icon: <ArrowUpOutlined /> },
            { label: "Utilización promedio de cupo (bal/Z)", val: fP(avgUtil), color: "text-blue-600", icon: <DashboardOutlined /> },
            { label: "VaR 95% cooperativa (1 día)", val: fUSD(var95), color: "text-red-600", icon: <AreaChartOutlined /> },
        ];
    }, [moResults, agencias, total]);

    const alerts = useMemo(
        () =>
            moResults
                .filter((r) => r.status !== "ok")
                .map((r) => {
                    const isRisk = r.status === "critical" || r.status === "under";
                    const msg =
                        r.status === "critical" ? `Saldo ${fUSD(r.bal)} muy por debajo del mínimo ${fUSD(r.mo.L)}. Acción urgente.`
                            : r.status === "under" ? `Saldo ${fUSD(r.bal)} bajo mínimo ${fUSD(r.mo.L)}. Solicitar fondos.`
                                : r.status === "over" ? `Excedente ${fUSD(r.bal - r.mo.H)} sobre el máximo. Invertir.`
                                    : "Saldo próximo al máximo. Monitorear.";
                    const chipTxt = { critical: "Crítico", under: "Déficit", over: "Excedente", "warn-high": "Límite", ok: "OK" }[r.status];
                    return { n: r.nombre, msg, isRisk, chipTxt, id: r.agenciaID };
                }),
        [moResults]
    );

    const exposure = useMemo(() => {
        let sumBal = 0, sumVaR = 0;
        const rows = moResults.map((r) => {
            const excess = r.bal - r.mo.Z;
            const sigma = Math.sqrt(r.sig2);
            const var95 = sigma * 1.645;
            const probDef = Math.max(0, Math.min(100, (1 - (r.bal - r.mo.L) / (2 * sigma || 1)) * 100));
            sumBal += r.bal; sumVaR += var95;
            return { r, excess, var95, probDef };
        });
        return { rows, sumBal, sumVaR, sumZ: totalZ };
    }, [moResults, totalZ]);

    const Ring = ({ pct, color, val, sub }: { pct: number; color: string; val: string; sub: string }) => (
        <div className="relative w-20 h-20">
            <svg width="80" height="80" viewBox="0 0 80 80" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="40" cy="40" r={RADIUS} fill="none" stroke="#eef1f6" strokeWidth="8" />
                <circle cx="40" cy="40" r={RADIUS} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - pct)} style={{ transition: "stroke-dashoffset 0.4s" }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <div className="font-mono text-[13px] font-bold text-slate-700">{val}</div>
                <div className="text-[8px] text-slate-400">{sub}</div>
            </div>
        </div>
    );

    return (
        <div className="space-y-2">
            {/* Resumen ejecutivo + anillos */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500 p-3">
                <div className="flex flex-col md:flex-row gap-4 items-center">
                    <div className="flex-1">
                        <div className="text-[12px] font-bold text-slate-700 mb-1">Resumen Ejecutivo de Riesgo de Liquidez</div>
                        <div className="text-[11px] text-slate-500 leading-relaxed">
                            La cooperativa mantiene una liquidez total de <strong>{fUSD(totalBal)}</strong> frente a un requerimiento óptimo de <strong>{fUSD(totalZ)}</strong> según el modelo Miller-Orr.
                            {" "}<strong>{ok} de {total}</strong> agencias se encuentran dentro del rango óptimo.
                            {underCount > 0 && <> <strong className="text-red-600">{underCount} agencia{underCount > 1 ? "s" : ""} presentan saldo bajo el mínimo crítico</strong> y requieren atención inmediata.</>}
                            {overCount > 0 && <> <strong className="text-amber-600">{overCount} agencia{overCount > 1 ? "s" : ""} tienen excedente</strong> susceptible de inversión.</>}
                        </div>
                    </div>
                    <div className="flex gap-4 flex-shrink-0">
                        <Ring pct={okPct} color="#10b981" val={`${ok}/${total}`} sub="En rango" />
                        <Ring pct={riskPct} color="#ef4444" val={`${total - ok}/${total}`} sub="En riesgo" />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {/* Heatmap */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                        <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 text-[11px]"><AppstoreOutlined /></div>
                        <div>
                            <div className="text-[11px] font-bold text-slate-700">Mapa de Calor — Riesgo por Agencia</div>
                            <div className="text-[9px] text-slate-400">Basado en distancia al cupo mínimo L</div>
                        </div>
                    </div>
                    <div className="p-3">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {moResults.map((r) => {
                                const c = HEAT_COLORS[r.status];
                                const dist = r.mo.L ? ((r.bal - r.mo.L) / r.mo.L) * 100 : 0;
                                return (
                                    <div key={r.agenciaID} className="rounded-lg p-2.5 flex flex-col gap-0.5" style={{ background: c.bg }}>
                                        <div className="text-[11px] font-semibold" style={{ color: c.fg }}>{r.nombre}</div>
                                        <div className="font-mono text-[14px] font-medium" style={{ color: c.fg }}>{fUSD(r.bal)}</div>
                                        <div className="text-[9px]" style={{ color: c.fg }}>{dist >= 0 ? "+" : ""}{dist.toFixed(0)}% vs L</div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="flex gap-3 mt-3 flex-wrap text-[9.5px] text-slate-400">
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: "rgba(16,185,129,0.7)" }} /> Riesgo bajo</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: "rgba(245,158,11,0.7)" }} /> Riesgo medio</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: "rgba(239,68,68,0.7)" }} /> Riesgo alto</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: "#c0392b" }} /> Crítico</span>
                        </div>
                    </div>
                </div>

                {/* Métricas + alertas */}
                <div className="flex flex-col gap-2">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                            <div className="w-6 h-6 rounded-md bg-red-50 flex items-center justify-center text-red-500 text-[11px]"><AreaChartOutlined /></div>
                            <div className="text-[11px] font-bold text-slate-700">Métricas de Riesgo</div>
                        </div>
                        <div className="p-3 space-y-0.5">
                            {metrics.map((m, i) => (
                                <div key={m.label} className={`flex items-center gap-3 py-1.5 ${i < metrics.length - 1 ? "border-b border-slate-100" : ""}`}>
                                    <span className={`text-[12px] w-4 text-center ${m.color}`}>{m.icon}</span>
                                    <div className="flex-1 text-[11px] text-slate-500">{m.label}</div>
                                    <div className={`font-mono text-[12px] font-semibold ${m.color}`}>{m.val}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                            <div className="w-6 h-6 rounded-md bg-amber-50 flex items-center justify-center text-amber-600 text-[11px]"><WarningOutlined /></div>
                            <div className="text-[11px] font-bold text-slate-700">Alertas Activas</div>
                        </div>
                        <div className="p-3 space-y-1.5">
                            {!alerts.length && (
                                <div className="text-center py-2 text-slate-400 text-[11px]"><span className="text-emerald-500 mr-1.5">✓</span>Sin alertas activas</div>
                            )}
                            {alerts.map((a) => (
                                <div key={a.id} className="flex items-start gap-2.5 p-2 rounded-lg border border-slate-200 bg-slate-50/60">
                                    <span className={`mt-0.5 text-[12px] ${a.isRisk ? "text-red-500" : "text-amber-500"}`}><ExclamationCircleOutlined /></span>
                                    <div className="flex-1">
                                        <div className="text-[11px] font-medium text-slate-700">{a.n}</div>
                                        <div className="text-[10px] text-slate-400">{a.msg}</div>
                                    </div>
                                    <Tag className={`text-[9px] rounded-lg font-semibold px-2 py-0.5 border-none flex-shrink-0 ${a.isRisk ? "bg-red-50 text-red-500" : "bg-amber-50 text-amber-600"}`}>{a.chipTxt}</Tag>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Pruebas de estrés */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                    <div className="w-6 h-6 rounded-md flex items-center justify-center text-emerald-400 text-[11px]" style={{ background: "#0d1520" }}><ExperimentOutlined /></div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-700">Pruebas de Estrés — Escenarios de Liquidez</div>
                        <div className="text-[9px] text-slate-400">Impacto simulado sobre los cupos óptimos y la posición de riesgo cooperativa</div>
                    </div>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {SCENARIOS.map((s) => {
                        const shockedBals = moResults.map((r) => r.bal * (1 + s.shock));
                        const defCount = shockedBals.filter((b, i) => b < moResults[i].mo.L).length;
                        const shortfall = shockedBals.reduce((a, b, i) => a + Math.max(0, moResults[i].mo.Z - b), 0);
                        return (
                            <div key={s.title} className="rounded-lg border border-slate-200 bg-white p-3 flex flex-col gap-2" style={{ borderTop: `3px solid ${s.color}` }}>
                                <div className="text-[11px] font-semibold text-slate-700">{s.title}</div>
                                <div className="text-[10px] text-slate-400 leading-snug">{s.desc}</div>
                                <div className="border-t border-slate-100 my-1" />
                                <div className="flex justify-between items-center">
                                    <div className="text-[9.5px] text-slate-400">Agencias en déficit</div>
                                    <div className="font-mono text-[13px] font-semibold" style={{ color: s.color }}>{defCount} / {total}</div>
                                </div>
                                <div className="flex justify-between items-center">
                                    <div className="text-[9.5px] text-slate-400">Brecha de liquidez</div>
                                    <div className="font-mono text-[12px] font-semibold" style={{ color: s.color }}>{fUSD(shortfall)}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Exposición consolidada */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
                    <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 text-[11px]"><TableOutlined /></div>
                    <div className="text-[11px] font-bold text-slate-700">Exposición Consolidada por Agencia</div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-[10px]">
                        <thead className="bg-slate-50">
                            <tr className="text-[9px] uppercase tracking-wider text-slate-400">
                                <th className="text-left font-semibold px-3 py-2">Agencia</th>
                                <th className="text-right font-semibold px-3 py-2">Saldo</th>
                                <th className="text-right font-semibold px-3 py-2">L Mínimo</th>
                                <th className="text-right font-semibold px-3 py-2">Z Óptimo</th>
                                <th className="text-right font-semibold px-3 py-2">H Máximo</th>
                                <th className="text-right font-semibold px-3 py-2">Déficit / Exceso</th>
                                <th className="text-right font-semibold px-3 py-2">VaR 95% (1d)</th>
                                <th className="text-right font-semibold px-3 py-2">Prob. Déficit</th>
                                <th className="text-left font-semibold px-3 py-2">Riesgo</th>
                            </tr>
                        </thead>
                        <tbody>
                            {exposure.rows.map(({ r, excess, var95, probDef }) => (
                                <tr key={r.agenciaID} className="border-t border-slate-50 hover:bg-slate-50/60">
                                    <td className="px-3 py-1.5 font-medium text-slate-700">{r.nombre}</td>
                                    <td className="px-3 py-1.5 text-right font-mono text-slate-600">{fUSD(r.bal)}</td>
                                    <td className="px-3 py-1.5 text-right font-mono text-amber-600">{fUSD(r.mo.L)}</td>
                                    <td className="px-3 py-1.5 text-right font-mono text-emerald-600">{fUSD(r.mo.Z)}</td>
                                    <td className="px-3 py-1.5 text-right font-mono text-red-500">{fUSD(r.mo.H)}</td>
                                    <td className={`px-3 py-1.5 text-right font-mono font-semibold ${excess >= 0 ? "text-emerald-600" : "text-red-500"}`}>{fUSD(excess, true)}</td>
                                    <td className="px-3 py-1.5 text-right font-mono text-slate-600">{fUSD(var95)}</td>
                                    <td className="px-3 py-1.5 text-right font-mono text-slate-500">{probDef.toFixed(1)}%</td>
                                    <td className="px-3 py-1.5"><Tag className={`text-[10px] rounded-lg font-semibold px-2 py-0.5 border-none ${RISK_CLS[r.status]}`}>{RISK_TXT[r.status]}</Tag></td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="border-t-2 border-slate-200 bg-slate-100 font-bold text-[10px]">
                                <td className="px-3 py-2 text-slate-700">TOTAL COOPERATIVA</td>
                                <td className="px-3 py-2 text-right font-mono text-slate-700">{fUSD(exposure.sumBal)}</td>
                                <td className="px-3 py-2" colSpan={3} />
                                <td className={`px-3 py-2 text-right font-mono ${exposure.sumBal - exposure.sumZ >= 0 ? "text-emerald-600" : "text-red-500"}`}>{fUSD(exposure.sumBal - exposure.sumZ, true)}</td>
                                <td className="px-3 py-2 text-right font-mono text-slate-700">{fUSD(exposure.sumVaR)}</td>
                                <td className="px-3 py-2" colSpan={2} />
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ExposicionRiesgo;
