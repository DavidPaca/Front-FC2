export interface AgenciaFeriadoDTO {
    agenciaID: number;
    agenciaNombre: string;
    feriadoID: number;
    fecha: string;
    descripcion: string;
    estado: string;
}

export interface AgenciaPorFeriadoResponseDTO {
    agenciaID: number;
    agenciaNombre: string;
}

export interface FeriadoAgrupadoResponseDTO {
    feriadoID: number;
    fecha: string;
    descripcion: string;
    // AgenciaPorFeriado: AgenciaPorFeriadoResponseDTO[];
    esNacional: number; // 👈 Agrégalo aquí que faltaba
    estado: string;      // 👈 Agrégalo aquí que faltaba
    agencias: AgenciaPorFeriadoResponseDTO[]; // 🚀 ¡REPARADO! Ahora coincide con la consola
}

