import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getProyeccionDiariaMotor, mensajeErrorMotor } from "../../../../services/motorFCService";
import { MetodoDiario, MotorFCOperacionTesoreriaDTO, MotorFCProyeccionDiariaDTO } from "../../../../types/motorFC";
import { aplicar, normalizar } from "../utils/diaria";
import useSeleccionDiaria from "./useSeleccionDiaria";

const DIAS_HISTORIA = 45;

interface Consulta {
    datos?: MotorFCProyeccionDiariaDTO;
    error?: string;
    cargando: boolean;
}

const clave = (corte: string | null, metodos: Record<string, MetodoDiario>) =>
    `${corte ?? "ultimo"}|${Object.keys(metodos)
        .sort()
        .map((k) => `${k}=${metodos[k]}`)
        .join(",")}`;

/**
 * Posición diaria del motor. Solo el corte y los métodos fijados vuelven a
 * consultarlo; las operaciones de tesorería y el colchón se aplican aquí.
 */
const useProyeccionDiaria = () => {
    const [corte, setCorte] = useState<string | null>(null);
    const [metodos, setMetodos] = useState<Record<string, MetodoDiario>>({});
    const [operaciones, setOperaciones] = useState<MotorFCOperacionTesoreriaDTO[]>([]);
    const [colchon, setColchon] = useState<number | null>(null);
    const [consultas, setConsultas] = useState<Record<string, Consulta>>({});
    const [ultimo, setUltimo] = useState<string | null>(null);
    const pedidas = useRef(new Set<string>());
    const montado = useRef(true);

    useEffect(() => {
        montado.current = true;
        return () => {
            montado.current = false;
        };
    }, []);

    const k = clave(corte, metodos);

    const pedir = useCallback((c: string | null, m: Record<string, MetodoDiario>, forzar = false) => {
        const kk = clave(c, m);
        if (!forzar && pedidas.current.has(kk)) return;
        pedidas.current.add(kk);
        const poner = (e: Consulta) => montado.current && setConsultas((x) => ({ ...x, [kk]: e }));
        poner({ cargando: true });
        getProyeccionDiariaMotor({ fechaCorte: c, metodos: m, diasHistoria: DIAS_HISTORIA })
            .then((d) => {
                const datos = normalizar(d);
                if (c === null && montado.current) setUltimo(datos.corte);
                poner({ datos, cargando: false });
            })
            .catch((e) => {
                pedidas.current.delete(kk);
                poner({ error: mensajeErrorMotor(e), cargando: false });
            });
    }, []);

    useEffect(() => {
        pedir(corte, metodos);
    }, [k]); // eslint-disable-line react-hooks/exhaustive-deps

    const actual = consultas[k];
    // Mientras llega la consulta nueva se sigue mostrando la anterior
    const vista = useRef<MotorFCProyeccionDiariaDTO | undefined>(undefined);
    if (actual?.datos) vista.current = actual.datos;
    const base = actual?.datos ?? (actual?.error ? undefined : vista.current);

    const datos = useMemo(() => (base ? aplicar(base, operaciones, colchon) : undefined), [base, operaciones, colchon]);

    const reintentar = useCallback(() => pedir(corte, metodos, true), [corte, metodos, pedir]);

    /** Con una selección de modelos nueva, todo lo proyectado antes queda viejo. */
    const recalcular = useCallback(() => {
        pedidas.current.clear();
        vista.current = undefined;
        setConsultas({});
        pedir(corte, metodos, true);
    }, [corte, metodos, pedir]);

    const seleccion = useSeleccionDiaria(corte, recalcular);

    return {
        datos,
        cargando: !!actual?.cargando,
        error: actual?.error,
        reintentar,
        ultimo,
        corte,
        setCorte,
        metodos,
        setMetodos,
        operaciones,
        setOperaciones,
        colchon,
        setColchon,
        seleccion,
    };
};

export type PosicionDiariaEstado = ReturnType<typeof useProyeccionDiaria>;

export default useProyeccionDiaria;
