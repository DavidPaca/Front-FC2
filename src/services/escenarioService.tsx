import axios from "axios";
import { EscenarioDTO, insertEscenarioDTO, BucketDTO, insertBucketDTO } from "../types/escenario";
import { FlujoCajaOperativoRequestDTO } from "../types/flujoCajaOperativo";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";

var API_URL = '';

const initializeEscenarioService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log('Escenario Service inicializado: ', API_URL);
}

// ************ ESCENARIO CRUD ************

const getAllEscenarios = async (): Promise<EscenarioDTO[]> => {
    try{
    const response = await api.get(`${API_URL}/Escenario/GetEscenarioAll`);
    return response.data;
    }
    catch (error) {
        console.error("Error al obtener escenarios:", error);
        throw error;
    }
};

const createEscenario = async (data: insertEscenarioDTO): Promise<EscenarioDTO> => {
    try {
        const response = await api.post(`${API_URL}/Escenario/InsertEscenario`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al crear escenario:", error);
        throw error;
    }
};

const updateEscenario = async (data: insertEscenarioDTO, id: number): Promise<EscenarioDTO> => {
    try {
        const response = await api.put(`${API_URL}/Escenario/UpdateEscenario?id=${id}`, data);
        console.log("Datos actualizados: ", response);
        return response.data;
    }
    catch (error) {
        console.error("Error al actualizar escenario:", error);
        throw error;
    }
};

const deleteEscenario = async (escenarioID: number) => {
    try {
        const response = await api.delete(`${API_URL}/Escenario/DeleteEscenario?id=${escenarioID}`);
        return response.data;
    }
    catch (error) {
        console.error("Error al eliminar escenario:", error);
        throw error;
    }
};

// ************ BUCKET CRUD ************

const getAllBuckets = async (): Promise<BucketDTO[]> => {
    try{
    const response = await api.get(`${API_URL}/Bucket/GetAll`);
    return response.data;
    }
    catch (error) {
        console.error("Error al obtener buckets:", error);
        throw error;
    }
};

const createBucket = async (data: insertBucketDTO): Promise<BucketDTO> => {
    try {
        const response = await api.post(`${API_URL}/Bucket/Insert`, data);
        return response.data;
    }
    catch (error) {
        console.error("Error al crear bucket:", error);
        throw error;
    }
};

const updateBucket = async (data: insertBucketDTO, id: number): Promise<BucketDTO> => {
    try {
        const response = await api.put(`${API_URL}/Bucket/Update?id=${id}`, data);
        console.log("Datos actualizados: ", response);
        return response.data;
    }
    catch (error) {
        console.error("Error al actualizar bucket:", error);
        throw error;
    }
};

const deleteBucket = async (bucketID: number) => {
    try {
        const response = await api.delete(`${API_URL}/Bucket/Delete?id=${bucketID}`);
        return response.data;
    }
    catch (error) {
        console.error("Error al eliminar bucket:", error);
        throw error;
    }
};

const deleteBucketByEscenarioID = async (escenarioID: number) => {
    try {
        const response = await api.delete(`${API_URL}/Bucket/DeleteBucketByEscenarioID?escenarioID=${escenarioID}`);
        return response.data;
    }
    catch (error) {
        console.error("Error al eliminar buckets por escenario:", error);
        throw error;
    }
};

// ************ FLUJO CAJA OPERATIVO ************
const getFlujoCajaOperativo = async (data: FlujoCajaOperativoRequestDTO): Promise<any[]> => {
    try {
        const response = await api.post(`${API_URL}/FlujoCajaOperativo/GetFlujoCajaOperativo`, data);
        return response.data?.data || response.data;
    }
    catch (error) {
        console.error("Error al obtener flujo de caja operativo:", error);
        throw error;
    }
};

// ************ FECHAS (provisional) ************
const getFechas = async (): Promise<string[]> => {
    try {
        // TODO: Reemplazar con endpoint real cuando esté disponible
        // const response = await api.get(`${API_URL}/Fechas/GetAll`);
        // return response.data;
        return ["2025-11-30", "2025-12-31", "2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30", "2026-05-31", "2026-06-30"];
    }
    catch (error) {
        console.error("Error al obtener fechas:", error);
        throw error;
    }
};

export {
    initializeEscenarioService,
    getAllEscenarios,
    createEscenario,
    updateEscenario,
    deleteEscenario,
    getAllBuckets,
    createBucket,
    updateBucket,
    deleteBucket,
    deleteBucketByEscenarioID,
    getFlujoCajaOperativo,
    getFechas
};
