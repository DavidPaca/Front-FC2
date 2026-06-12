import axios from "axios";
import { AgenciaDTO, insertAgenciaDTO } from "../types/agencia";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";

var API_URL = '';

const initializeAgenciaService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log('Agencia Service inicializado: ', API_URL);
}

const getAllAgencias = async (): Promise<AgenciaDTO[]> => {
    try{
    const response = await api.get(`${API_URL}/Agencia/GetAll`);
    return response.data;
    }
    catch (error) {
        console.error("Error al obtener agencias:", error);
        throw error;
    }
};

const createAgencia = async (data: insertAgenciaDTO): Promise<AgenciaDTO> => {
    try {
        const response = await api.post(`${API_URL}/Agencia/Insert`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al crear agencia:", error);
        throw error;
    }
};

const updateAgencia = async (data: insertAgenciaDTO, id: number): Promise<AgenciaDTO> => {
    try {
        const response = await api.put(`${API_URL}/Agencia/Update/${id}`, data);
        console.log("Datos actualizados: ", response);
        return response.data;
    }
    catch (error) {
        console.error("Error al actualizar agencia:", error);
        throw error;
    }
};

// const deleteAgencia = async ( id: number): Promise<AgenciaDTO> => {
const deleteAgencia = async (agenciaID: number) => {
    try {
        const response = await api.delete(`${API_URL}/Agencia/Delete/${agenciaID}`);
        return response.data;
    }
    catch (error) {
        console.error("Error al eliminar agencia:", error);
        throw error;
    }
};

export { initializeAgenciaService, getAllAgencias, createAgencia, updateAgencia, deleteAgencia };


// https://localhost:7048/api/Usuario/GetUserInstitucion
// https://localhost:7100/api/Usuario/GetUserInstitucion