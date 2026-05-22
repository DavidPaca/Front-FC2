import axios from "axios";
import { Provincia } from "../types/provincia";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
var API_URL = '';

const initializeProvinciaService = (config:RoutesConfig) => {
  API_URL = config.REACT_APP_SAU_API_URL;
  console.log('Provincia Service inicializado: ', API_URL);
}

const getAllProvincia = async (): Promise<Provincia[]> => {
  const response = await api.get(`${API_URL}/Provincia/GetAll`);
  return response.data;
};
const getProvinciaByPais = async (pais: string): Promise<Provincia[]> => {
  const response = await api.get(`${API_URL}/Provincia/GetByPais?paisIso2=${pais}`);
  return response.data;
};
export { initializeProvinciaService, getAllProvincia, getProvinciaByPais };