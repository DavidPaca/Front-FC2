import axios from 'axios';
import { devLog } from '../utils/devLog';
// Crear una instancia de axios
const axiosInstance = axios.create({
  //baseURL: process.env.REACT_APP_API_FC, // Reemplaza con tu URL base
  timeout: 120000,
});

export const initializeAuthService = (config) => {
    const apiURL = config.REACT_APP_API_URL;
    axiosInstance.defaults.baseURL = apiURL;
    devLog('Auth Interceptor inicializado: ', apiURL);
}

// Función para obtener el token del localStorage
const getAuthToken = () => {
  return document.cookie
          .split(";")
          .map((cookie) => cookie.trim())
          .find((cookie) => cookie.startsWith("authToken"))?.replace("authToken=", "");
};

// Agregar un interceptor para las solicitudes
axiosInstance.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para manejar respuestas y redireccionar en caso de error
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log(error);
     if (error.response?.status === 401) {
      console.error('Sesión expirada o token inválido');
      localStorage.removeItem('authToken');
      sessionStorage.clear();
      window.top.location.href= '/login';//Redirige a tu pagina de inicio/default page
    }
    
    if (!error.response && error.code === 'ERR_NETWORK') {
      // Las pantallas que saben manejar la caída por su cuenta (por ejemplo
      // mostrando datos de respaldo) marcan la petición con
      // `omitirRedireccion500` para que el error les llegue en vez de salir a /500.
      if (error.config?.omitirRedireccion500) {
        return Promise.reject(error);
      }

      console.error('Error de red detectado. Redirigiendo a /500.');

      // Evita que el error se propague a React y fuerza la redirección
      window.location.href = '/500';

      return new Promise(() => {}); // Retorna una promesa vacía para evitar que se propague
    }

   

    return Promise.reject(error);
  }
);

export default axiosInstance;
