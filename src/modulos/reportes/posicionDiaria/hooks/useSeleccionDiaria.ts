import { useCallback, useEffect, useRef, useState } from "react";
import { estadoSeleccionDiariaMotor, iniciarSeleccionDiariaMotor, mensajeErrorMotor } from "../../../../services/motorFCService";
import { ModoSeleccion, MotorFCEstadoSeleccionDTO } from "../../../../types/motorFC";

const CADA_MS = 5000;
const REINTENTO_MS = 15000;

export type ModoLanzable = Exclude<ModoSeleccion, "personalizado">;

/** Lo que la pantalla avisa después de pulsar o al terminar una corrida que estaba siguiendo. */
export type AvisoSeleccion =
    | { tipo: "terminada"; modo: ModoSeleccion; nOrigenes: number; duracionSeg: number }
    | { tipo: "vigente"; modo: ModoSeleccion; generadaEn: string | null; pedido: ModoLanzable }
    | { tipo: "error"; mensaje: string; modo: ModoLanzable | null };

export interface Avance {
    hechos: number;
    total: number;
    pct: number;
    iniciadaEn: Date | null;
    /** null hasta tener ritmo (primeras fechas). */
    faltanMin: number | null;
}

export const avanceDe = (e: MotorFCEstadoSeleccionDTO, ahora = Date.now()): Avance => {
    const iniciadaEn = e.iniciadaEn ? new Date(e.iniciadaEn) : null;
    const pct = e.total > 0 ? Math.min(100, Math.round((100 * e.hechos) / e.total)) : 0;
    let faltanMin: number | null = null;
    if (iniciadaEn && e.hechos > 0 && e.total > e.hechos) {
        const porFecha = (ahora - iniciadaEn.getTime()) / e.hechos;
        faltanMin = Math.max(1, Math.round((porFecha * (e.total - e.hechos)) / 60000));
    }
    return { hechos: e.hechos, total: e.total, pct, iniciadaEn, faltanMin };
};

/**
 * Selección de modelos diarios en segundo plano: se lanza con /Iniciar y se sigue
 * consultando /Estado mientras esté en curso, aunque la haya lanzado otro usuario
 * o la corrida nocturna. `alTerminar` se llama cuando una corrida seguida termina bien.
 */
const useSeleccionDiaria = (corte: string | null, alTerminar: () => void) => {
    const [estado, setEstado] = useState<MotorFCEstadoSeleccionDTO>();
    const [iniciando, setIniciando] = useState(false);
    const [aviso, setAviso] = useState<AvisoSeleccion>();
    const montado = useRef(true);
    const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const anterior = useRef<MotorFCEstadoSeleccionDTO | undefined>(undefined);
    const corteActual = useRef(corte);
    corteActual.current = corte;
    const terminar = useRef(alTerminar);
    terminar.current = alTerminar;
    const vigente = (c: string | null) => montado.current && c === corteActual.current;

    const recibir = useCallback((e: MotorFCEstadoSeleccionDTO) => {
        const previo = anterior.current;
        anterior.current = e;
        setEstado(e);
        if (previo?.estado !== "en_curso" || e.estado === "en_curso") return;
        if (e.estado === "terminada" && e.vigente) {
            setAviso({ tipo: "terminada", modo: e.vigente.modo, nOrigenes: e.vigente.nOrigenes, duracionSeg: e.vigente.duracionSeg });
            terminar.current();
        } else if (e.estado === "error" || e.estado === "interrumpida") {
            setAviso({
                tipo: "error",
                modo: (previo.modo as ModoLanzable) ?? null,
                mensaje: e.estado === "interrumpida" ? "El cálculo se interrumpió (probablemente se reinició el motor)." : e.error || "El motor no pudo terminar el cálculo.",
            });
        }
    }, []);

    const consultar = useCallback(
        (c: string | null) => {
            clearTimeout(temporizador.current);
            estadoSeleccionDiariaMotor(c)
                .then((e) => {
                    if (!vigente(c)) return;
                    recibir(e);
                    if (e.estado === "en_curso") temporizador.current = setTimeout(() => consultar(c), CADA_MS);
                })
                .catch(() => {
                    // Un fallo suelto no corta el seguimiento de una corrida en curso
                    if (vigente(c) && anterior.current?.estado === "en_curso")
                        temporizador.current = setTimeout(() => consultar(c), REINTENTO_MS);
                });
        },
        [recibir] // eslint-disable-line react-hooks/exhaustive-deps
    );

    useEffect(() => {
        montado.current = true;
        anterior.current = undefined;
        setEstado(undefined);
        setAviso(undefined);
        consultar(corte);
        return () => {
            montado.current = false;
            clearTimeout(temporizador.current);
        };
    }, [corte, consultar]);

    const iniciar = useCallback(
        (modo: ModoLanzable) => {
            setIniciando(true);
            setAviso(undefined);
            iniciarSeleccionDiariaMotor({ fechaCorte: corte, modo })
                .then((e) => {
                    if (!vigente(corte)) return;
                    // El motor no repite lo que ya está calculado: el completo cubre al rápido
                    if (e.estado !== "en_curso" && e.vigente)
                        setAviso({ tipo: "vigente", modo: e.vigente.modo, generadaEn: e.vigente.generadaEn, pedido: modo });
                    recibir(e);
                    if (e.estado === "en_curso") temporizador.current = setTimeout(() => consultar(corte), CADA_MS);
                })
                .catch((err) => vigente(corte) && setAviso({ tipo: "error", mensaje: mensajeErrorMotor(err), modo }))
                .finally(() => montado.current && setIniciando(false));
        },
        [corte, consultar, recibir] // eslint-disable-line react-hooks/exhaustive-deps
    );

    return {
        estado,
        enCurso: estado?.estado === "en_curso",
        puedeElegir: !!estado?.puedeElegir,
        iniciando,
        iniciar,
        aviso,
        cerrarAviso: () => setAviso(undefined),
    };
};

export type SeleccionDiariaEstado = ReturnType<typeof useSeleccionDiaria>;

export default useSeleccionDiaria;
