import axios from "axios";
import { Parroquia, ParroquiaDTO } from "../types/parroquia";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
var API_URL = '';

const initializeParroquiaService = (config:RoutesConfig) => {
  API_URL = config.REACT_APP_SAU_API_URL;
  console.log('Parroquia Service inicializado: ', API_URL);
}

const getAllParroquia = async (): Promise<Parroquia[]> => {
  const response = await axios.get(`${API_URL}/Parroquia/GetParroquiaAll`);
  return response.data;
};

const getParroquiaByProvinciaCanton = async (codigoProvincia: string, codigoCanton: string): Promise<ParroquiaDTO[]> => {
  console.log("codigoProvincia SERVICE: ", codigoProvincia);
  console.log("codigoCanton SERVICE: ", codigoCanton);
  const response = await axios.get(`${API_URL}/Parroquia/GetParroquiaByProvinciaCanton?codigoProvincia=${codigoProvincia}&codigoCanton=${codigoCanton}`);
  return response.data;
};

export { initializeParroquiaService, getAllParroquia, getParroquiaByProvinciaCanton };


