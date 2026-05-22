import axios from "axios";
import { AgenciaDTO, insertAgenciaDTO } from "../types/agencia";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";

const API_URL = '';

const initializeAgenciaService = (config:RoutesConfig) => {
  const apiURL = config.REACT_APP_API_URL;
  console.log('Agencia Service inicializado: ', apiURL);
}

const getAllAgencias = async (): Promise<AgenciaDTO[]> => {
  const response = await api.get(`${API_URL}/Agencia/GetAll`);
  return response.data;
};

const createAgencia = async (data: insertAgenciaDTO): Promise<AgenciaDTO> => {
  const response = await api.post(`${API_URL}/Agencia/Insert`, data);
  return response.data;
};

export { initializeAgenciaService, getAllAgencias, createAgencia };