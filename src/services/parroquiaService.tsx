import axios from "axios";
import { Parroquia, ParroquiaDTO } from "../types/parroquia";
const API_URL = process.env.REACT_APP_API_SA;

const getAllParroquia = async (): Promise<Parroquia[]> => {
  const response = await axios.get(`${API_URL}/Parroquia/GetParroquiaAll`);
  return response.data;
};



