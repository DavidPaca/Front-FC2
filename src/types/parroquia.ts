export interface Parroquia {
    parroquiaID: number;
    codigoProvincia: string;
    codigoCanton: string;
    codigo: string;
    descripcion: string;
    estado: string;
};

export interface ParroquiaDTO {
    parroquiaID: number;
    codigoProvincia: string;
    codigoCanton: string;
    codigo: string;
    nombreCanton: string;
    nombreParroquia: string;
};
  