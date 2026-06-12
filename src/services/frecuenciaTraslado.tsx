import { FrecuenciaTraslado } from "../types/frecuenciaTraslado";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
var API_URL = '';

const initializeFrecuenciaTrasladoService = (config:RoutesConfig) => {
  API_URL = config.REACT_APP_API_URL;
  console.log('FrecuenciaTraslado Service inicializado: ', API_URL);
}

const getAllFrecuenciaTraslado = async (): Promise<FrecuenciaTraslado[]> => {
  const response = await api.get(`${API_URL}/FrecuenciaTraslado/GetFrecuenciaTrasladoAll`);
  return response.data;
};

export { initializeFrecuenciaTrasladoService, getAllFrecuenciaTraslado };