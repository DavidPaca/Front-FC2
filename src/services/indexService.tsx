import { RoutesConfig } from "../types/routesConfig";
import { devGroupEnd, devGroupStart, devLog } from "../utils/devLog";
import { initializeAuthService } from "../interceptors/authInterceptor.js";
import { initializeAgenciaService } from "./agenciaService";
import { initializeCantonService } from "./cantonService";
import { initializeProvinciaService } from "./provinciaService";
import { initializeParroquiaService } from "./parroquiaService";
import { initializeHorarioAtencionService } from "./horarioAtencionService";
import { initializeUserService } from "./userService";
import { initializeBovedaTransportadoraService } from "./bovedaTransportadoraService";
import { initializeFrecuenciaTrasladoService } from "./frecuenciaTraslado";
import { initializeTransportadoraService } from "./transportadoraService";
import { initializeAgenciaFeriadoService } from "./agenciaFeriadoService";
import { initializeFeriadoService } from "./feriadoService";
import { initializeEscenarioService } from "./escenarioService";
import { initializeEntidadFinancieraService } from "./entidadFinancieraService";
import { initializeGestionRiesgoService } from "./gestionRiesgoService";
import { initializeFlujoCajaOperativoEstadisticoService } from "./flujoCajaOperativoEstadisticoService";
import { initializeDashboardService } from "./dashboardService";
import { initializeMotorFCService } from "./motorFCService";
import { initializeCargaDatosService } from "./cargaDatosService";

type ServiceInitializer = (config: RoutesConfig) => void;


const allServices: ServiceInitializer[] = [
  initializeAuthService,
  initializeAgenciaService,
  initializeCantonService,
  initializeProvinciaService,
  initializeParroquiaService,
  initializeHorarioAtencionService,
  initializeUserService,
  initializeBovedaTransportadoraService,
  initializeFrecuenciaTrasladoService,
  initializeTransportadoraService,
  initializeAgenciaFeriadoService,
  initializeFeriadoService,
  initializeEscenarioService,
  initializeEntidadFinancieraService,
  initializeGestionRiesgoService,
  initializeFlujoCajaOperativoEstadisticoService,
  initializeDashboardService,
  initializeMotorFCService,
  initializeCargaDatosService,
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