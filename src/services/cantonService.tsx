import axios from "axios";
import { Canton } from "../types/canton";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
const API_URL = '';

const initializeCantonService = (config:RoutesConfig) => {
  const apiURL = config.REACT_APP_API_URL;
  console.log('Canton Service inicializado: ', apiURL);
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
