export interface EscenarioDTO {
    escenarioID: number;
    nombre: string;
    descripcion: string;
    estado: string;
}

export interface insertEscenarioDTO {
    nombre: string;
    descripcion: string;
    estado?: string;
}

export interface BucketDTO {
    bucketID: number;
    nombre: string;
    rangoInicio: number;
    rangoFin: number;
    estado: string;
    escenarioID: number;
    escenarioNombre: string;
}

export interface insertBucketDTO {
    nombre: string;
    descripcion?: string;
    rangoInicio: number;
    rangoFin: number;
    estado: string;
    escenarioID: number;
}
