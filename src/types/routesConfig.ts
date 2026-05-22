export interface RoutesConfig {
  REACT_APP_API_URL: string;
  REACT_APP_BASE_URL: string;
  REACT_APP_SAU_API_URL: string;
  REACT_APP_SAU_BASE_URL: string;
  REACT_APP_BASE_PATH: string;
  REACT_APP_INSTITUCION_ID: number;
  REACT_APP_SSO_DEPLOY_PATH: string;
}
export interface ConfigContextValue{
  config: RoutesConfig;
  isLoading: boolean;
}