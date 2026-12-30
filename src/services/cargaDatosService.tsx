import api from "../interceptors/authInterceptor";
import { RoutesConfig } from "../types/routesConfig";
import {
    CargaBitacoraDTO,
    CargaResumenDTO,
    EstructuraCarga,
    EstructurasDetalleDTO,
    MotorSaludDTO,
    RespuestaSubidaDTO,
} from "../types/cargaDatos";

var API_URL = "";

// Un ZIP con un año de B13 son 365 archivos en una sola transacción; el interceptor corta a los 120 s.
const TIMEOUT_SUBIDA_MS = 600000;

const initializeCargaDatosService = (config: RoutesConfig) => {
    API_URL = config.REACT_APP_API_URL;
    console.log("CargaDatos Service inicializado: ", API_URL);
};

const opciones = (extra: object = {}) => ({ omitirRedireccion500: true, ...extra } as any);

/** Las subidas responden `{ message, detalle? }` al fallar; GetResumenCarga, ResponseHandler con `message`. */
const mensajeErrorCarga = (error: any): string => {
    const data = error?.response?.data;
    if (data?.message) return data.detalle ? `${data.message} ${data.detalle}` : data.message;
    if (error?.code === "ECONNABORTED") return "El servidor tardó demasiado en procesar los archivos.";
    if (error?.code === "ERR_NETWORK") return "No se pudo conectar con la API.";
    return error?.message || "No se pudieron cargar los archivos.";
};

/** Sube uno o varios .xml/.zip de la estructura en una sola petición (la API la procesa de forma atómica). */
const subirEstructura = async (estructura: EstructuraCarga, files: File[]): Promise<RespuestaSubidaDTO> => {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    const response = await api.post(
        `${API_URL}/Tmp${estructura}/Upload${estructura}Xml`,
        form,
        opciones({ timeout: TIMEOUT_SUBIDA_MS })
    );
    return response.data;
};

const getResumenCarga = async (estructura: EstructuraCarga): Promise<CargaResumenDTO> => {
    const response = await api.get(`${API_URL}/Carga/GetResumenCarga`, opciones({ params: { estructura } }));
    return response.data?.data;
};

const getCargas = async (): Promise<CargaBitacoraDTO[]> => {
    const response = await api.get(`${API_URL}/Carga/GetCargas`, opciones());
    return response.data?.data ?? [];
};

const getEstructurasDetalle = async (): Promise<EstructurasDetalleDTO> => {
    const response = await api.get(`${API_URL}/Carga/GetEstructurasDetalle`, opciones());
    return response.data?.data;
};

const getSaludMotor = async (): Promise<MotorSaludDTO> => {
    const response = await api.get(`${API_URL}/MotorFC/GetSalud`, opciones());
    return response.data?.data;
};

export {
    initializeCargaDatosService,
    mensajeErrorCarga,
    subirEstructura,
    getResumenCarga,
    getCargas,
    getEstructurasDetalle,
    getSaludMotor,
};
