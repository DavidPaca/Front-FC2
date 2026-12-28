import React from "react";
import { Select } from "antd";
import { MetodoDiario, MotorFCProyeccionDiariaDTO, RubroOperacion } from "../../../../types/motorFC";
import { dec, porcentaje, usd } from "../../flujoCajaOperativoEconometrico/utils/econometrico";
import { COLOR, Cifra, Cifras, Encabezado, Estado, Panel } from "../../flujoCajaOperativoEconometrico/components/ui";
import { METODOS, METODO_CORTO, SUPUESTOS, fLarga, gruposDe } from "../utils/diaria";

const pctONada = (f: number | null | undefined, d = 1) => (f == null ? "—" : `${f > 0 ? "+" : ""}${porcentaje(f, d)}`);

const PrecisionModelo: React.FC<{
    D: MotorFCProyeccionDiariaDTO;
    metodos: Record<string, MetodoDiario>;
    setMetodos: (m: Record<string, MetodoDiario>) => void;
    cargando: boolean;
}> = ({ D, metodos, setMetodos, cargando }) => {
    const S = D.seleccion;
    const grupos = gruposDe(D.tramos);
    const ctl = grupos.map((g) => ({ g, ...(S.controles?.[g] ?? {}) }));
    const ch = D.colchon;
    const dia: (typeof ctl)[number] = ctl[0] ?? { g: "" };

    /* Holgura del saldo mínimo de cada horizonte sobre el colchón, frente al error p90 del flujo neto en ese horizonte. */
    const holgura = (g: string) => {
        if (!ch) return null;
        const ts = D.tramos.filter((t) => t.grupo === g);
        const desde = ts[0].desde - 1;
        const dias = D.saldo.diario.slice(desde, ts[ts.length - 1].hasta).filter((_, i) => D.opera[desde + i]);
        return dias.length ? Math.min(...dias) - ch.valor : null;
    };

    const fijar = (clave: string, m: MetodoDiario) => {
        const nuevo = { ...metodos };
        if (m === "auto") delete nuevo[clave];
        else nuevo[clave] = m;
        setMetodos(nuevo);
    };

    return (
        <div className="space-y-2">
            <Encabezado
                titulo="Precisión del modelo"
                sub="Posición diaria · error del flujo neto operativo en tramos ya observados, con la selección de métodos vigente"
                meta={[
                    ["Selección al", S.corte ? fLarga(S.corte) : "—"],
                    ["Orígenes evaluados", S.nOrigenes || "—"],
                ]}
            />

            <Cifras columnas={4}>
                <Cifra et="Error mediano, días 1–15" v={usd(dia.error_mediano)} d="Por día, flujo neto operativo" />
                <Cifra et="Error p90, días 1–15" v={usd(dia.error_p90)} d="9 de cada 10 días quedan por debajo" borde={COLOR.aviso} />
                <Cifra
                    et="Mejora sobre «sin cambio»"
                    v={<span className={(dia.habilidad ?? 0) > 0 ? "econ-pos" : "econ-neg"}>{pctONada(dia.habilidad)}</span>}
                    d="Días 1–15; mayor que 0 indica que el modelo aporta"
                    borde={(dia.habilidad ?? 0) > 0 ? COLOR.pos : COLOR.neg}
                />
                <Cifra et="Colchón de liquidez" v={ch ? usd(ch.valor) : "Sin definir"} d="Se define arriba, junto al corte" />
            </Cifras>

            <Panel
                titulo="Control por horizonte"
                sub="Flujo neto operativo, sin operaciones de tesorería"
                sinRelleno
                nota={
                    <>
                        <p className="m-0">
                            <b>WAPE</b> es la suma de errores absolutos sobre la suma del flujo neto real. <b>Mejora sobre «sin cambio»</b> compara el
                            error con el de repetir el último flujo; si es negativa, en ese horizonte conviene no confiar en el modelo más que en la
                            referencia.
                        </p>
                        <p className="m-0">
                            Es un control de seguimiento: usa la selección vigente sobre tramos que ya ocurrieron. La medida estricta, con la selección
                            que se habría tenido en cada fecha, está en la validación del motor.
                        </p>
                    </>
                }
            >
                <table className="econ-dat">
                    <thead>
                        <tr>
                            <th className="izq">Horizonte</th>
                            <th>Tramos evaluados</th>
                            <th>Error mediano</th>
                            <th>Error p90</th>
                            <th>WAPE</th>
                            <th>Mejora sobre «sin cambio»</th>
                            {ch && (
                                <>
                                    <th>Holgura sobre el colchón</th>
                                    <th className="izq">¿Cubre el error p90?</th>
                                </>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {ctl.map((c) => {
                            const h = holgura(c.g);
                            return (
                                <tr key={c.g}>
                                    <td className="izq">{c.g}</td>
                                    <td>{c.n ?? "—"}</td>
                                    <td>{usd(c.error_mediano)}</td>
                                    <td>{usd(c.error_p90)}</td>
                                    <td>{c.wape_neto == null ? "—" : porcentaje(c.wape_neto)}</td>
                                    <td className={(c.habilidad ?? 0) > 0 ? "econ-pos" : "econ-neg"}>{pctONada(c.habilidad)}</td>
                                    {ch && (
                                        <>
                                            <td className={h != null && h < 0 ? "econ-neg" : ""}>{usd(h)}</td>
                                            <td className="izq">
                                                {c.error_p90 == null || h == null ? (
                                                    "—"
                                                ) : h >= c.error_p90 ? (
                                                    <Estado nivel="ok">Sí</Estado>
                                                ) : (
                                                    <Estado nivel="mal">No</Estado>
                                                )}
                                            </td>
                                        </>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </Panel>

            <Panel
                titulo="Método por rubro y horizonte"
                sub="Puede fijar un método para un rubro; el motor recalcula"
                sinRelleno
                nota={
                    <p className="m-0">
                        Un método reemplaza al paseo aleatorio solo si reduce su error en al menos {porcentaje(1 - (S.umbral || 0.85))} en ese rubro y
                        horizonte. El factor indicado (×) contrae el pronóstico hacia cero cuando el método tiende a sobrestimar.
                    </p>
                }
            >
                <table className="econ-dat">
                    <thead>
                        <tr>
                            <th className="izq">Rubro</th>
                            {grupos.map((g) => (
                                <th key={g} className="izq">
                                    {g}
                                </th>
                            ))}
                            <th className="izq">Método fijado</th>
                        </tr>
                    </thead>
                    <tbody>
                        {D.rubros.map((r) => {
                            const supuesto = SUPUESTOS.includes(r.clave as RubroOperacion);
                            return (
                                <tr key={r.clave}>
                                    <td className="concepto">
                                        {r.nombre}
                                        <span className="cod">{r.cuentas}</span>
                                    </td>
                                    {supuesto ? (
                                        <td colSpan={grupos.length} className="izq econ-t3">
                                            Operaciones de tesorería registradas por la entidad
                                        </td>
                                    ) : (
                                        grupos.map((g) => {
                                            const m = r.porGrupo ? r.porGrupo[g] : r.metodo;
                                            const l = r.lambda ? r.lambda[g] : null;
                                            return (
                                                <td key={g} className="izq">
                                                    {r.componentes
                                                        ? `Ensamble: ${r.componentes.map((x) => METODO_CORTO[x] || x).join(", ")}`
                                                        : METODO_CORTO[m] || m}
                                                    {l != null && l < 0.995 && <span className="econ-t3"> ×{dec(l, 2)}</span>}
                                                </td>
                                            );
                                        })
                                    )}
                                    <td className="izq">
                                        {!supuesto && (
                                            <Select
                                                size="small"
                                                className="min-w-[200px]"
                                                aria-label={`Método para ${r.nombre}`}
                                                value={metodos[r.clave] ?? "auto"}
                                                disabled={cargando}
                                                onChange={(m) => fijar(r.clave, m)}
                                                options={(Object.keys(METODOS) as MetodoDiario[]).map((k) => ({ value: k, label: METODOS[k] }))}
                                            />
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </Panel>
        </div>
    );
};

export default PrecisionModelo;
