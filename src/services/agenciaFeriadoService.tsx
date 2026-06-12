import { AgenciaFeriadoDTO, AgenciaPorFeriadoResponseDTO, FeriadoAgrupadoResponseDTO } from "../types/agenciaFeriado";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";

var API_URL = '';

const initializeAgenciaFeriadoService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log('Agencia Feriado Service inicializado: ', API_URL);
}

// const getAllAgenciasFeriado = async (): Promise<AgenciaFeriadoDTO[]> => {
const getAllAgenciasFeriado = async (): Promise<FeriadoAgrupadoResponseDTO[]> => {
    try{
        const response = await api.get(`${API_URL}/AgenciaFeriado/GetAgenciaFeriadoAll`);
        return response.data;
    }
    catch (error) {
        console.error("Error al obtener Agencias y Feriados:", error);
        throw error;
    }
};

export { initializeAgenciaFeriadoService, getAllAgenciasFeriado };