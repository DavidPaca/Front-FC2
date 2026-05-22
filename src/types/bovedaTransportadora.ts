export interface BovedaTransportadoraDTO {
    bovedaTransportadoraID: number;
    agenciaID: number;
    agenciaNombre: string;
    codigo: string;
    estado: string;
    cupoSuperior: number;
    cupoInferior: number;
    Responsable: string;
    transportadoraID: number;
    transportadoraNombre: string;
    contacto: string;
    frecuenciaTrasladoID: number;
    frecuenciaTrasladoNombre: string;
    placa: string;
};

export interface insertBovedaTransportadoraDTO {
    agenciaID: number;
    codigo: string;
    cupoSuperior: number;
    cupoInferior: number;
    responsableID: number;
    transportadoraID: number;
    contacto: string;
    frecuenciaTrasladoID: number;
    placa: string;
};