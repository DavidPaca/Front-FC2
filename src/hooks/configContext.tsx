import React, { createContext, useContext, useEffect, useState } from "react";
import { ConfigContextValue, RoutesConfig } from "../types/routesConfig";
import { initializeServices } from "../services/indexService";
import { devLog } from "../utils/devLog";

const ConfigContext = createContext<ConfigContextValue | null>(null);

const initialConfig: RoutesConfig = {
  REACT_APP_API_URL: "",
  REACT_APP_BASE_URL: "",
  REACT_APP_SAU_API_URL: "",
  REACT_APP_SAU_BASE_URL: "",
  REACT_APP_BASE_PATH: "",
  REACT_APP_INSTITUCION_ID: 0,
  REACT_APP_SSO_DEPLOY_PATH: "",
};

export const useConfig = (): ConfigContextValue => {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error("useConfig must be used within a ConfigProvider");
  }
  return context;
};

interface ConfigProviderProps {
  children: React.ReactNode;
}

export const ConfigProvider: React.FC<ConfigProviderProps> = ({ children }) => {
  const [config, setConfig] = useState<RoutesConfig>(initialConfig);
  const [isLoading, setIsLoading] = useState(true);

  const [servicesInitialized, setServicesInitialized] = useState(false);

  useEffect(() => {
    devLog("🟢 [ConfigProvider]: COMPONENTE MONTADO. Iniciando FETCH.");
    const loadConfig = async () => {
      try {
        const response = await fetch("/config/routes.json");
        if (!response.ok) {
          throw new Error("Error al cargar la configuración");
        }
        const configValue: RoutesConfig = await response.json();
        devLog("✅ [ConfigProvider]: FETCH exitoso. Config:", configValue);
        setConfig(configValue);
        if (!servicesInitialized) {
          initializeServices(configValue);
          setServicesInitialized(true);
        }
      } catch (error) {
        console.error("Error al cargar la configuración:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadConfig();
    return () => {
      console.warn("🛑🛑 [ConfigProvider]: COMPONENTE DESMONTADO (Reinicialización del Root) 🛑🛑");
    };
  }, []);

  useEffect(() => {
        // Ejecutar solo si ya cargó, hay config y la inicialización NO ha ocurrido
        if (!isLoading && Object.keys(config).length > 0 && !servicesInitialized) {
            devLog("⚙️ [ConfigProvider]: Inicializando Servicios con la Config final.");
            initializeServices(config);
            setServicesInitialized(true); // Bloquea futuras ejecuciones
        }
    }, [isLoading, config, servicesInitialized]); // Dependencia: Incluye los 3 valores

  const value: ConfigContextValue = { config, isLoading };

  if (isLoading) {
    return <div>Cargando...</div>;
  }

  return (
    <ConfigContext.Provider value={{ config, isLoading }}>
      {children}
    </ConfigContext.Provider>
  );
};
