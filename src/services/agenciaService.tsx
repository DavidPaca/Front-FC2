import axios from "axios";
import { AgenciaDTO, insertAgenciaDTO } from "../types/agencia";
const API_URL = process.env.REACT_APP_API_FC;

const getAllAgencias = async (): Promise<AgenciaDTO[]> => {
  const response = await axios.get(`${API_URL}/Agencia/GetAll`);
  return response.data;
};

const createAgencia = async (data: insertAgenciaDTO): Promise<AgenciaDTO> => {
  const response = await axios.post(`${API_URL}/Agencia/Insert`, data);
  return response.data;
};

export { getAllAgencias, createAgencia };