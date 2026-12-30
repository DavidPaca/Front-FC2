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

/** GET api/Carga/GetCargas */
export interface CargaBitacoraDTO {
    cargaID: number;
    fechaCorte: string;
    periodicidad: string;
    estructura: string;
    fuente: string;
    archivo: string | null;
    filas: number;
    simulado: boolean;
    reemplazo: boolean;
    usuario: string | null;
    cargadoEn: string;
}

export interface CuadreLineaDTO {
    concepto: string;
    cuenta: string;
    estructura: number;
    b11: number | null;
    diferencia: number | null;
    /** null si ese corte no tiene B11. */
    cuadra: boolean | null;
}

export interface EstructuraCorteDTO {
    fechaCorte: string;
    d01: number | null;
    c01: number | null;
    c02: number | null;
    s01: number | null;
    cuadre: CuadreLineaDTO[];
}

/** GET api/Carga/GetEstructurasDetalle */
export interface EstructurasDetalleDTO {
    cortesB11: number;
    b11Desde: string | null;
    b11Hasta: string | null;
    cortes: EstructuraCorteDTO[];
}

/** GET api/MotorFC/GetSalud */
export interface MotorSaludDTO {
    estado: string;
    motorVersion: string;
    baseConectada: boolean;
    cortesDisponibles: number;
    ultimoCorte: string | null;
    primerProyectable: string | null;
}
