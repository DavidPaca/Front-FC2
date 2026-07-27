import { EntidadFinancieraDTO, insertEntidadFinancieraDTO } from "../types/entidadFinanciera";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";

var API_URL = '';

const initializeEntidadFinancieraService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log('EntidadFinanciera Service inicializado: ', API_URL);
}

const getAllEntidadesFinancieras = async (): Promise<EntidadFinancieraDTO[]> => {
    try {
        const response = await api.get(`${API_URL}/EntidadFinanciera/GetAll`);
        return response.data;
    }
    catch (error) {
        console.error("Error al obtener entidades financieras:", error);
        throw error;
    }
};

const createEntidadFinanciera = async (data: insertEntidadFinancieraDTO): Promise<EntidadFinancieraDTO> => {
    try {
        const response = await api.post(`${API_URL}/EntidadFinanciera/Insert`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al crear entidad financiera:", error);
        throw error;
    }
};

const updateEntidadFinanciera = async (data: insertEntidadFinancieraDTO, id: number): Promise<EntidadFinancieraDTO> => {
    try {
        const response = await api.put(`${API_URL}/EntidadFinanciera/Update/${id}`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al actualizar entidad financiera:", error);
        throw error;
    }
};

const deleteEntidadFinanciera = async (entidadFinancieraID: number) => {
    try {
        const response = await api.delete(`${API_URL}/EntidadFinanciera/Delete/${entidadFinancieraID}`);
        return response.data;
    }
    catch (error) {
        console.error("Error al eliminar entidad financiera:", error);
        throw error;
    }
};

export { initializeEntidadFinancieraService, getAllEntidadesFinancieras, createEntidadFinanciera, updateEntidadFinanciera, deleteEntidadFinanciera };
