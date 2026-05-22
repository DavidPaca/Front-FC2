
export interface FeriadoAgenciaDTO {
    id: number;
    nombre: number
};

export interface FeriadoDTO {
    fechaID: number;
    fecha: Date;
    descripcion: string;
    esNacional: boolean;
    estado: string;
};

export interface insertFeriadoDTO {
    fecha: Date;
    descripcion: string;
    esNacional: boolean;
    feriadoAgencia: FeriadoAgenciaDTO[];
};