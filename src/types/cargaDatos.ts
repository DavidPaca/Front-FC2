/** Estructuras SEPS que se suben por XML/ZIP (api/Tmp{X}/Upload{X}Xml). */
export type EstructuraCarga = "D01" | "C01" | "C02" | "S01" | "B11" | "B13";

/** Último archivo registrado en dbo.Cargas para la estructura. */
export interface CargaUltimaDTO {
    cargadoEn: string;
    usuario: string | null;
    fechaCorte: string;
    archivo: string | null;
    /** XML_SEPS en las cargas desde pantalla; BACKFILL en los registros iniciales del script 008. */
    fuente: string;
    filas: number;
    reemplazo: boolean;
}

/** GET api/Carga/GetResumenCarga?estructura= */
export interface CargaResumenDTO {
    estructura: EstructuraCarga;
    ultimaCarga: CargaUltimaDTO | null;
    totalRegistros: number;
    cortes: number;
    corteDesde: string | null;
    corteHasta: string | null;
    cortesSimulados: number;
}

export interface RespuestaSubidaDTO {
    message: string;
    totalRegistros: number;
}
