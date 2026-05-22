export interface BovedaDTO {
    bovedaID: number;
    agenciaID: number;
    agenciaNombre: string;
    codigo: string;
    responsableID: number;
    responsableNombre: string;
    responsableLiquidezID: number;
    responsableLiquidezNombre: string;
    telefonoContacto: string;
    cupoEfectivoID: number;
    desde: Date;
    hasta: Date;
    limiteInferior: number;
    limiteSuperior: number;
    saldoOptimo: number;
};

export interface insertBovedaDTO {
    agenciaID: number;
    codigo: string;
    responsableID: number;
    responsableLiquidezID: number;
    tipo: number;      // 1: Agencia, 2: Bovedas
    limiteInferior: number;
    limiteSuperior: number;
    saldoOptimo: number;
};
