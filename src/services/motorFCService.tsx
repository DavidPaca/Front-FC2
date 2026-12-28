import api from "../interceptors/authInterceptor";
import { RoutesConfig } from "../types/routesConfig";
import {
    MotorFCCortesDTO,
    MotorFCEstadoSeleccionDTO,
    MotorFCProyeccionDiariaDTO,
    MotorFCProyeccionDiariaRequestDTO,
    MotorFCProyeccionDTO,
    MotorFCProyeccionRequestDTO,
    MotorFCSeleccionDiariaRequestDTO,
} from "../types/motorFC";

var API_URL = "";

// La primera proyección de un corte elige el modelo de cada rubro (1-2 min);
// el interceptor corta a los 120 s.
const TIMEOUT_PROYECCION_MS = 200000;

const initializeMotorFCService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log("MotorFC Service inicializado: ", API_URL);
};

/**
 * `omitirRedireccion500`: si la API no responde, el error llega a la pantalla
 * en vez de sacar al usuario a /500 (ver authInterceptor).
 */
const opciones = (extra: object = {}) => ({ omitirRedireccion500: true, ...extra } as any);

/** Mensaje legible de un error de api/MotorFC (ResponseHandler.Error trae `message`). */
const mensajeErrorMotor = (error: any): string =>
    error?.response?.data?.message ||
    (error?.code === "ECONNABORTED" ? "El motor tardó demasiado en responder." : error?.message) ||
    "Error al consultar el motor de proyección.";

const getCortesMotor = async (): Promise<MotorFCCortesDTO> => {
    const response = await api.get(`${API_URL}/MotorFC/GetCortes`, opciones());
    return response.data?.data;
};

const getProyeccionMotor = async (data: MotorFCProyeccionRequestDTO): Promise<MotorFCProyeccionDTO> => {
    const response = await api.post(`${API_URL}/MotorFC/Proyeccion`, data, opciones({ timeout: TIMEOUT_PROYECCION_MS }));
    return response.data?.data;
};

const getProyeccionDiariaMotor = async (data: MotorFCProyeccionDiariaRequestDTO): Promise<MotorFCProyeccionDiariaDTO> => {
    const response = await api.post(`${API_URL}/MotorFC/ProyeccionDiaria`, data, opciones({ timeout: TIMEOUT_PROYECCION_MS }));
    return response.data?.data;
};

/**
 * Lanza la selección de modelos diarios en segundo plano y responde al momento con su estado.
 * Solo administradores (MotorFC:UsuariosReelegir); si no, la API responde 403.
 */
const iniciarSeleccionDiariaMotor = async (data: MotorFCSeleccionDiariaRequestDTO): Promise<MotorFCEstadoSeleccionDTO> => {
    const response = await api.post(`${API_URL}/MotorFC/ProyeccionDiaria/Seleccion/Iniciar`, data, opciones());
    return response.data?.data;
};

/** Avance de la selección en curso (también la nocturna) y selección vigente del corte. */
const estadoSeleccionDiariaMotor = async (fechaCorte: string | null): Promise<MotorFCEstadoSeleccionDTO> => {
    const response = await api.get(`${API_URL}/MotorFC/ProyeccionDiaria/Seleccion/Estado`, opciones({ params: fechaCorte ? { fechaCorte } : {} }));
    return response.data?.data;
};

export {
    initializeMotorFCService,
    mensajeErrorMotor,
    getCortesMotor,
    getProyeccionMotor,
    getProyeccionDiariaMotor,
    iniciarSeleccionDiariaMotor,
    estadoSeleccionDiariaMotor,
};
