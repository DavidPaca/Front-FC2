import axios from "axios";
import { Canton } from "../types/canton";
const API_URL = process.env.REACT_APP_API_SA;

const getAllCanton = async (): Promise<Canton[]> => {
  const response = await axios.get(`${API_URL}/Canton/GetAll`);
  return response.data;
};

const GetCantonByProvincia = async (selectedProvinciaCodigo: string, paisIso2: string): Promise<Canton[]> => {
  const response = await axios.get(`${API_URL}/Canton/GetByProvincia?codigoProvincia=${selectedProvinciaCodigo}&paisIso2=${paisIso2}`);
  return response.data;
};

export { getAllCanton, GetCantonByProvincia };
