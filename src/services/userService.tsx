import axios from "axios";
import api from '../interceptors/authInterceptor';
import { RoutesConfig } from "../types/routesConfig";
import { GetUsuariosByInstitucionDTO, TokenRequest } from "../types/user";

const API_URL = '';

const initializeUserService = (config:RoutesConfig) => {
  const apiURL = config.REACT_APP_SAU_API_URL;
  console.log('User Service inicializado: ', apiURL);
}

const validateToken = async (token: TokenRequest) => {
  const response = await api.post(`${API_URL}/Usuario/ValidarJWT`, token, {withCredentials: true});
  return response.data;
};

const getUsersByIntitucion = async (institucionID: number): Promise<GetUsuariosByInstitucionDTO[]> => {
  const response = await api.get(`${API_URL}/Usuario/GetUsuarioByInstitucion?institucionID=${institucionID}`);
  return response.data;
};

export { initializeUserService, validateToken, getUsersByIntitucion };