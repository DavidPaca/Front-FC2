export interface FlujoCajaOperativoRequestDTO {
    escenarioID: number;
    fecha: string;
    mesesBase?: number;
    saldoInicial?: number;
    tasaRenovacion?: number;
    metodoRecuperacion?: string;
    metodoRenovacion?: string;
    diaPago?: number;
}

export interface FlujoCajaOperativoRow {
    [key: string]: any;
    Seccion: string;
    Origen: string;
    Concepto: string;
    'TOTAL HORIZONTE': number;
}