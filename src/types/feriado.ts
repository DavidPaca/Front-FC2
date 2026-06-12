
export interface FeriadoAgenciaDTO {
    agenciaID: number;
    agenciaNombre: string;
};

export interface FeriadoDTO {
    fechaID: number;
    fecha: Date;
    descripcion: string;
    esNacional: number;
    AgenciaID: number;
    AgenciaNombre: string;
    estado: string;
};

export interface insertFeriadoDTO {
    // fechaID: number;
    fecha: Date;
    descripcion: string;
    esNacional: number;
    feriadoAgencia: FeriadoAgenciaDTO[];
    estado?: string;
};

export interface updateFeriadoDTO {
    // fechaID: number;
    // fecha: Date;
    descripcion: string;
    esNacional: number;
    feriadoAgencia: FeriadoAgenciaDTO[];
    estado?: string;
};

