import { useEffect, useState } from "react";

/** Puntos de quiebre, alineados con los de Tailwind que usa el resto de la pantalla. */
export const PUNTOS_DE_QUIEBRE = { sm: 640, md: 768, lg: 1024, xl: 1280 } as const;

export type PuntoDeQuiebre = keyof typeof PUNTOS_DE_QUIEBRE;

type Mapa = Record<PuntoDeQuiebre, boolean>;

const NOMBRES = Object.keys(PUNTOS_DE_QUIEBRE) as PuntoDeQuiebre[];

/**
 * Se evalúa con `matchMedia` —y no con `window.innerWidth`— para que el
 * resultado coincida exactamente con las media queries de Tailwind: en
 * algunos contenedores embebidos `innerWidth` no refleja el ancho real
 * del viewport de maquetación.
 */
const calcular = (): Mapa => {
    if (typeof window === "undefined" || !window.matchMedia) {
        return { sm: true, md: true, lg: true, xl: true };
    }
    return NOMBRES.reduce((acc, nombre) => {
        acc[nombre] = window.matchMedia(`(min-width: ${PUNTOS_DE_QUIEBRE[nombre]}px)`).matches;
        return acc;
    }, {} as Mapa);
};

const sonIguales = (a: Mapa, b: Mapa) => NOMBRES.every((n) => a[n] === b[n]);

/**
 * Indica qué puntos de quiebre están activos.
 *
 * Se reevalúa tanto con el evento `resize` como con los `change` de cada
 * media query: por separado ninguno de los dos resulta fiable en todos los
 * entornos, y juntos garantizan que las tablas reaccionen al redimensionar.
 */
export const usePuntosDeQuiebre = (): Mapa => {
    const [estado, setEstado] = useState<Mapa>(calcular);

    useEffect(() => {
        const revisar = () => setEstado((previo) => {
            const actual = calcular();
            return sonIguales(actual, previo) ? previo : actual;
        });

        const consultas = NOMBRES.map((n) => window.matchMedia(`(min-width: ${PUNTOS_DE_QUIEBRE[n]}px)`));
        consultas.forEach((c) => c.addEventListener("change", revisar));
        window.addEventListener("resize", revisar);
        revisar();

        return () => {
            consultas.forEach((c) => c.removeEventListener("change", revisar));
            window.removeEventListener("resize", revisar);
        };
    }, []);

    return estado;
};

export default usePuntosDeQuiebre;
