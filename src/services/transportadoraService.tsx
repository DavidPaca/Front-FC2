import { transportadora } from "../types/transportadoras";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
var API_URL = '';

const initializeTransportadoraService = (config:RoutesConfig) => {
  API_URL = config.REACT_APP_API_URL;
  console.log('Transportadora Service inicializado: ', API_URL);
}

const getAllTransportadora = async (): Promise<transportadora[]> => {
    try{
        const response = await api.get(`${API_URL}/Transportadora/GetTransportadoraAll`);
        return response.data;
    }
    catch (error) {
        console.error("Error al obtener transportadoras:", error);
        throw error;
    }
};

export { initializeTransportadoraService, getAllTransportadora };