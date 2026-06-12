import { HorarioAtencion } from "../types/horarioAtencion";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
var API_URL = '';

const initializeHorarioAtencionService = (config:RoutesConfig) => {
  API_URL = config.REACT_APP_API_URL;
  console.log('Horario Atencion Service inicializado: ', API_URL);
}

const getAllHorarioAtencion = async (): Promise<HorarioAtencion[]> => {
    const response = await api.get(`${API_URL}/HorarioAtencion/GetHorarioAtencioAll`);
    console.log("HORARIO ATENCION SERVICE", response);
  return response.data;
};

export { initializeHorarioAtencionService, getAllHorarioAtencion };
