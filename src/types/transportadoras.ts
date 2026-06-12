export interface transportadora {
    transportadoraID: number;
    nombre: string;
    codigo: string;
    ruc: string;
    estado: string;
};

export interface insertTransportadoraDTO {
    nombre: string;
    codigo: string;
    ruc: string;
};