import axios from "axios";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
import { GetUsuariosByInstitucionDTO, TokenRequest } from "../types/user";

var API_URL = '';

const initializeUserService = (config: RoutesConfig) => {
  // API_URL = config.REACT_APP_SAU_API_URL;
  API_URL = config.REACT_APP_SAU_API_URL;
  console.log('User Service inicializado: ', API_URL);
}

const validateToken = async (token: TokenRequest) => {
  const response = await api.post(`${API_URL}/Usuario/ValidarJWT`, token, { withCredentials: true });
  return response.data;
};

const getUsersByIntitucion = async (institucionID: number): Promise<GetUsuariosByInstitucionDTO[]> => {
  const response = await api.get(`${API_URL}/Usuario/GetUsuarioByInstitucion?institucionID=${institucionID}`);
  return response.data;
};

const getUserInstitucion = async () =>{
  try{
    const response = await api.get(`${API_URL}/Usuario/GetUserInstitucion`);
    return response.data;
  }
  catch (error) {
    console.error("Error al obtener usuarios:", error);
    throw error;
  }
};

export { initializeUserService, validateToken, getUsersByIntitucion, getUserInstitucion };