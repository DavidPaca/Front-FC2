import{insertFeriadoDTO, FeriadoDTO} from "../types/feriado";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";

var API_URL = '';

const initializeFeriadoService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log('Feriado Service inicializado: ', API_URL);
}

const createFeriado = async (data: insertFeriadoDTO) => {
    try {
        const response = await api.post(`${API_URL}/Feriado/Insert`, data);
        return response.data;
    }   
    catch (error) {
        console.error("Error al crear Feriado:", error);
        throw error;
    }
};

const updateFeriado = async (data: insertFeriadoDTO, id: number) => {
    try {
        const response = await api.put(`${API_URL}/Feriado/Update/${id}`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al actualizar Feriado:", error);
        throw error;
    }
};

const deleteFeriado = async (id: number) => {
    try {
        const response = await api.delete(`${API_URL}/Feriado/Delete/${id}`);
        return response.data;
    }
    catch (error) {
        console.error("Error al eliminar Feriado:", error);
        throw error;
    }
};

export { initializeFeriadoService, createFeriado, updateFeriado, deleteFeriado };