import axios from "axios";
import { Parroquia, ParroquiaDTO } from "../types/parroquia";
const API_URL = process.env.REACT_APP_API_SA;

const getAllParroquia = async (): Promise<Parroquia[]> => {
  const response = await axios.get(`${API_URL}/Parroquia/GetParroquiaAll`);
  return response.data;
};

const getParroquiaByProvinciaCanton = async (codigoProvincia: string, codigoCanton: string): Promise<ParroquiaDTO[]> => {
  const response = await axios.get(`${API_URL}/Parroquia/GetParroquiaByProvinciaCanton?codigoProvincia=${codigoProvincia}&codigoCanton=${codigoCanton}`);
  return response.data;
};

export { getAllParroquia, getParroquiaByProvinciaCanton };


