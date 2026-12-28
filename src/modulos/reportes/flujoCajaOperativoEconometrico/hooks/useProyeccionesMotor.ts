import { useCallback, useEffect, useRef, useState } from "react";
import { getProyeccionMotor, mensajeErrorMotor } from "../../../../services/motorFCService";
import { BaseRubros, HorizonteMotor, MotorFCProyeccionDTO } from "../../../../types/motorFC";

export interface EstadoProyeccion {
    datos?: MotorFCProyeccionDTO;
    error?: string;
    cargando: boolean;
}

const clave = (corte: string, horizonte: HorizonteMotor, base: BaseRubros) => `${corte.slice(0, 10)}|${horizonte}|${base}`;

/**
 * Proyecciones del motor por corte, horizonte y base. Cada una se pide una sola
 * vez por sesión: la primera de un corte elige modelos y tarda minutos.
 */
const useProyeccionesMotor = () => {
    const [mapa, setMapa] = useState<Record<string, EstadoProyeccion>>({});
    const pedidas = useRef(new Set<string>());
    const montado = useRef(true);

    useEffect(() => {
        montado.current = true;
        return () => {
            montado.current = false;
        };
    }, []);

    const poner = (k: string, e: EstadoProyeccion) => montado.current && setMapa((m) => ({ ...m, [k]: e }));

    const pedir = useCallback((corte: string, horizonte: HorizonteMotor, base: BaseRubros, reelegirModelo = false) => {
        const k = clave(corte, horizonte, base);
        if (!reelegirModelo && pedidas.current.has(k)) return;
        pedidas.current.add(k);
        poner(k, { cargando: true });
        getProyeccionMotor({ fechaCorte: corte.slice(0, 10), horizonte, baseRubros: base, reelegirModelo })
            .then((datos) => poner(k, { datos, cargando: false }))
            .catch((e) => poner(k, { error: mensajeErrorMotor(e), cargando: false }));
    }, []);

    const obtener = useCallback(
        (corte: string | null, horizonte: HorizonteMotor, base: BaseRubros): EstadoProyeccion | undefined =>
            corte ? mapa[clave(corte, horizonte, base)] : undefined,
        [mapa]
    );

    const reintentar = useCallback(
        (corte: string, horizonte: HorizonteMotor, base: BaseRubros) => {
            pedidas.current.delete(clave(corte, horizonte, base));
            pedir(corte, horizonte, base);
        },
        [pedir]
    );

    /** Vuelve a elegir los modelos del corte; descarta lo calculado con la selección anterior. */
    const reelegir = useCallback(
        (corte: string, base: BaseRubros) => {
            const prefijo = `${corte.slice(0, 10)}|`;
            const sufijo = `|${base}`;
            const vigente = (k: string) => !(k.startsWith(prefijo) && k.endsWith(sufijo));
            pedidas.current = new Set(Array.from(pedidas.current).filter(vigente));
            setMapa((m) => Object.fromEntries(Object.entries(m).filter(([k]) => vigente(k))));
            pedir(corte, "MENSUAL", base, true);
        },
        [pedir]
    );

    return { obtener, pedir, reintentar, reelegir };
};

export default useProyeccionesMotor;
