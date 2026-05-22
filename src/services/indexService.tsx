import { RoutesConfig } from "../types/routesConfig";
import { devGroupEnd, devGroupStart, devLog } from "../utils/devLog";
import { initializeAuthService } from "../interceptors/authInterceptor.js";
import { initializeAgenciaService } from "./agenciaService";
import { initializeCantonService } from "./cantonService";
import { initializeProvinciaService } from "./provinciaService";
import { initializeParroquiaService } from "./parroquiaService";

type ServiceInitializer = (config: RoutesConfig) => void;


const allServices: ServiceInitializer[] = [
  initializeAuthService,
  initializeAgenciaService,
  initializeCantonService,
  initializeProvinciaService,
  initializeParroquiaService,
];

//Funcion Maestra de inicialización de servicios
export const initializeServices = (config: RoutesConfig) => {
  if (config.REACT_APP_API_URL === "") {
    console.warn(
      "La configuración de la API está vacía. Es posible que aún esté cargando."
    );
    return;
  }

  devGroupStart("⚙️ Inicialización de Servicios de Runtime");
  allServices.forEach((initializer) => {
    initializer(config);
  });
  devLog(`✅ ${allServices.length} servicios inicializados con éxito.`);
  devGroupEnd();
};