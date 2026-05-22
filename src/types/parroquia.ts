export interface Parroquia {
    parroquiaID: number;
    codigoProvincia: string;
    codigoCanton: string;
    codigo: string;
    descripcion: string;
    estado: string;
};

export interface ParroquiaDTO {
    codigoProvincia: string;
    codigoCanton: string;
    codigo: string;
    nombreCanton: string;
    nombreParroquia: string;
};
  