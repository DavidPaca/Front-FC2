import { RoutesConfig } from "../types/routesConfig";
import { devGroupEnd, devGroupStart, devLog } from "../utils/devLog";
import { initializeAuthService } from "../interceptors/authInterceptor.js";

type ServiceInitializer = (config: RoutesConfig) => void;


const allServices: ServiceInitializer[] = [
  initializeAuthService,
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