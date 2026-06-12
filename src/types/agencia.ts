export interface AgenciaDTO {
    agenciaID: number;
    nombre: string;
    codigoInterno: string;
    codigoSEPS: string;
    direccion: string;
    horarioAtencionID: number;
    numeroBovedas: string;
    provinciaID: number;
    provinciaNombre: string;
    cantonID: number;
    cantonNombre: string;
    parroquiaID: number;
    parroquiaNombre: string;
    responsable: string;
    celular: string;
    numeroIP: string;
};

export interface insertAgenciaDTO {
    nombre: string;
    codigoInterno: string;
    codigoSEPS: string;
    direccion: string;
    horarioAtencionID: number;
    numeroBovedas: string;
    provinciaID: number;
    cantonID: number;
    parroquiaID: number;
    responsable: string;
    celular: string;
    numeroIP: string;
};