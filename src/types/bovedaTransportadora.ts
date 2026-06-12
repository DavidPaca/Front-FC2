export interface BovedaTransportadoraDTO {
    bovedaTransportadoraID: number;
    agenciaID: number;
    agenciaNombre: string;
    codigo: string;
    cupoSuperior: number;
    cupoInferior: number;
    responsableID: number;
    responsable: string;
    transportadoraID: number;
    transportadoraNombre: string;
    contacto: string;
    frecuenciaTrasladadoID: number;
    frecuenciaTrasladoNombre: string;
    placa: string;
    estado: string;
};

export interface insertBovedaTransportadoraDTO {
    agenciaID: number;
    codigo: string;
    cupoSuperior: number;
    cupoInferior: number;
    responsableID: number;
    transportadoraID: number;  
    contacto: string;
    frecuenciaTrasladadoID: number;  
    placa: string;
    estado: string;
};