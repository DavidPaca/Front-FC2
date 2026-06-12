import { BovedaDTO, insertBovedaDTO } from "../types/boveda";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
var API_URL = '';

const initializeBovedaService = (config: RoutesConfig) => {
    //   API_URL = config.REACT_APP_SAU_API_URL;
    API_URL = config.REACT_APP_API_URL;
    console.log('Boveda Service inicializado: ', API_URL);
}

const getAllBoveda = async (): Promise<BovedaDTO[]> => {
    const response = await api.get(`${API_URL}/Boveda/GetAll`);
    return response.data;
};

// const createBoveda = async (data: insertBovedaDTO): Promise<BovedaDTO> => {
const createBoveda = async (data: insertBovedaDTO) => {
    try {
        const response = await api.post(`${API_URL}/Boveda/Insert`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al crear Boveda:", error);
        throw error;
    }
};

// const updateBoveda = async (data: any) => {
const updateBoveda = async (data: insertBovedaDTO, bovedaID: number) => {
    try {
        const response = await api.put(`${API_URL}/Boveda/Update/${bovedaID}`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al actualizar Boveda:", error);
        throw error;
    }
};

const deleteBoveda = async (bovedaID: number) => {
    try {
        const response = await api.delete(`${API_URL}/Boveda/Delete/${bovedaID}`);
        return response.data;
    }
    catch (error) {
        console.error("Error al eliminar Boveda:", error);
        throw error;
    }
};

export { initializeBovedaService, getAllBoveda, createBoveda, updateBoveda, deleteBoveda };

