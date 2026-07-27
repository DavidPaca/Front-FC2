export interface EntidadFinancieraDTO {
    entidadFinancieraID: number;
    nombre: string;
    ruc?: string;
    direccion?: string;
    contacto?: string;
    cuentaCorriente?: string;
    cuentaAhorros?: string;
};

export interface insertEntidadFinancieraDTO {
    nombre: string;
    ruc?: string;
    direccion?: string;
    contacto?: string;
    cuentaCorriente?: string;
    cuentaAhorros?: string;
};
