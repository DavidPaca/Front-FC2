import axios from "axios";
import { Canton } from "../types/canton";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
var API_URL = '';

const initializeCantonService = (config:RoutesConfig) => {
  API_URL = config.REACT_APP_SAU_API_URL;
  console.log('Canton Service inicializado: ', API_URL);
}

const getAllCanton = async (): Promise<Canton[]> => {
  const response = await api.get(`${API_URL}/Canton/GetAll`);
  return response.data;
};

const GetCantonByProvincia = async (selectedProvinciaCodigo: string, paisIso2: string): Promise<Canton[]> => {
  const response = await api.get(`${API_URL}/Canton/GetByProvincia?codigoProvincia=${selectedProvinciaCodigo}&paisIso2=${paisIso2}`);
  return response.data;
};

export { initializeCantonService, getAllCanton, GetCantonByProvincia };
