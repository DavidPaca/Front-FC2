import { BovedaTransportadoraDTO, insertBovedaTransportadoraDTO } from "../types/bovedaTransportadora";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
var API_URL = '';

const initializeBovedaTransportadoraService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log('Boveda Transportadora Service inicializado: ', API_URL);
}

const getAllBovedaTransportadora = async (): Promise<BovedaTransportadoraDTO[]> => {
    try{
        const response = await api.get(`${API_URL}/BovedaTransportadora/GetAll`);
        return response.data;
    }
    catch (error) {
        console.error("Error al obtener BovedaTransportadora:", error);
        throw error;
    }
};
  
const createBovedaTransportadora = async (data: insertBovedaTransportadoraDTO) => {
    try {
        const response = await api.post(`${API_URL}/BovedaTransportadora/Insert`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al crear BovedaTransportadora:", error);
        throw error;
    }
};

const updateBovedaTransportadora = async (data: insertBovedaTransportadoraDTO, bovedaTransportadoraID: number) => {
    try {
        const response = await api.put(`${API_URL}/BovedaTransportadora/Update/${bovedaTransportadoraID}`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al actualizar BovedaTransportadora:", error);
        throw error;
    }
};

const deleteBovedaTransportadora = async (bovedaTransportadoraID: number) => {
    try {
        const response = await api.delete(`${API_URL}/BovedaTransportadora/Delete/${bovedaTransportadoraID}`);
        return response.data;
    }
    catch (error) {
        console.error("Error al eliminar BovedaTransportadora:", error);
        throw error;
    }
};

export { initializeBovedaTransportadoraService, getAllBovedaTransportadora, createBovedaTransportadora, updateBovedaTransportadora, deleteBovedaTransportadora };