import { useCallback, useState } from "react";
import Swal from "sweetalert2";
import { mensajeErrorCarga, subirEstructura } from "../../../services/cargaDatosService";
import { EstructuraCarga } from "../../../types/cargaDatos";
import { num } from "../utils/carga";

export interface ResultadoSubida {
    ok: boolean;
    archivos: string[];
    mensaje: string;
    en: Date;
}

export interface EstadoSubida {
    files: File[];
    subiendo: boolean;
    resultado: ResultadoSubida | null;
}

const VACIO: EstadoSubida = { files: [], subiendo: false, resultado: null };

/**
 * Estado de subida por estructura: cambiar de pestaña no pierde los archivos elegidos
 * ni el resultado de la última subida.
 */
const useSubidas = (onExito: (estructura: EstructuraCarga) => void) => {
    const [estados, setEstados] = useState<Partial<Record<EstructuraCarga, EstadoSubida>>>({});

    const parchar = useCallback(
        (e: EstructuraCarga, cambio: Partial<EstadoSubida>) =>
            setEstados((prev) => ({ ...prev, [e]: { ...(prev[e] ?? VACIO), ...cambio } })),
        []
    );

    const de = (e: EstructuraCarga): EstadoSubida => estados[e] ?? VACIO;
    const setFiles = (e: EstructuraCarga, files: File[]) => parchar(e, { files });
    const nuevaCarga = (e: EstructuraCarga) => parchar(e, VACIO);

    /** `antesDeSubir` puede cancelar la subida devolviendo false. */
    const subir = async (e: EstructuraCarga, antesDeSubir?: () => Promise<boolean>) => {
        const files = de(e).files;
        if (files.length === 0) return;
        if (antesDeSubir && !(await antesDeSubir())) return;

        const archivos = files.map((f) => f.name);
        parchar(e, { subiendo: true });
        try {
            const r = await subirEstructura(e, files);
            const mensaje = `${num(r.totalRegistros)} registros cargados en ${e}.`;
            parchar(e, { files: [], subiendo: false, resultado: { ok: true, archivos, mensaje, en: new Date() } });
            onExito(e);
            Swal.fire({ title: "Carga completada", text: mensaje, icon: "success", confirmButtonColor: "#2563eb" });
        } catch (error) {
            const mensaje = mensajeErrorCarga(error);
            parchar(e, { subiendo: false, resultado: { ok: false, archivos, mensaje, en: new Date() } });
            Swal.fire({ title: `No se cargó el ${e}`, text: mensaje, icon: "error", confirmButtonColor: "#ef4444" });
        }
    };

    return { de, setFiles, nuevaCarga, subir };
};

export default useSubidas;
