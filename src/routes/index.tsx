import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Navigate,
  useLocation,
} from "react-router-dom";
import React, { useState, useEffect, lazy, Suspense } from "react";
import { Spin } from "antd";

//Carga normal
import Home from "../home";
import Agencia from "../modulos/mantenimiento/agencia";
import Boveda from "../modulos/mantenimiento/boveda";
import BovedaTransportadora from "../modulos/mantenimiento/bovedaTransportadora";
import Feriado from "../modulos/mantenimiento/feriado";
import FlujoCajaOperativo from "../modulos/reportes/FlujoCajaOperativo";
import FlujoCajaOperativoEstadistico from "../modulos/reportes/FlujoCajaOperativoEstadistico";
import PosicionDiaria from "../modulos/reportes/posicionDiaria/PosicionDiaria";
import Escenario from "../modulos/parametrizacion/escenario/escenario";
import EntidadFinanciera from "../modulos/backoffice/entidadFinanciera";
import GestionRiesgo from "../modulos/gestionRiesgo/gestionRiesgo";
import Dashboard from "../modulos/dashboard/dashboard";
import CargarEstructuras from "../modulos/datos/CargarEstructuras";
import CargarBalances from "../modulos/datos/CargarBalances";
import CargarDatos from "../modulos/datos/CargarDatos";

//Carga perezosa de la página
const Error500 = lazy(() => import("../500"));
const Error404 = lazy(() => import("../404"));

const Configuracion = lazy(
  () => import("../modulos/Administracion/Configuracion")
);

// Componente para mostrar durante la carga de componentes lazy
const LoadingFallback = () => (
  <div className="flex justify-center items-center h-full w-full py-8">
    <Spin size="large" tip="Cargando..." />
  </div>
);

// Layout - Mientras el contenido se carga presenta un spinner
const Layout = () => {
  const location = useLocation();
  // Efecto para manejar navegación - lo ideal en una SPA es mantener el estado durante la navegación
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex flex-col h-screen p-4">
      <Suspense fallback={<LoadingFallback />}>
        <Outlet />
      </Suspense>
    </div>
  );
};

// Proteccion de rutas
const ProtectedRoute = ({ children }: any) => {
  // Implementar verificación de autenticación
  const cokkieAuth = document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("authToken"))
    ?.replace("authToken=", "");

  const isAuthenticated = cokkieAuth !== undefined; //Para mayor seguridad enviar el token al API SSO y verificarlo (POST:/api/Usuario/ValidarJWT)

  // if (!isAuthenticated) {
  //   return <Navigate to="/home" replace />; //Navegar a la pagina de incio
  // }

  return children;
};

//Rutas
const AppRoutes = () => {
  return (
    <Routes>
      {/* Rutas públicas */}
      {/* La opción "Inicio" del SSO abre la raíz o /home: ambas llevan al Dashboard Gerencial */}
      <Route path="/" element={<Navigate to="/Dashboard/Inicio" replace />} />
      <Route path="/home" element={<Navigate to="/Dashboard/Inicio" replace />} />
      {/* Página de referencia de componentes del Starter Kit IDCE */}
      <Route path="/starter-kit" element={<Home />} />
      <Route path="/500" element={<Error500 />} />
      <Route path="/404" element={<Error404 />} />
      {/*Rutas protegidas con layout (PONER EL NOMBRE DEL PRODUCTO al path padre)*/}
      <Route
        path="/Dashboard"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard/>}/>
        <Route path="Inicio" element={<Dashboard/>}/>
        <Route path="Administracion/Configuracion" element={<Configuracion />}/>
        <Route path="Mantenimiento/Agencia" element={<Agencia/>}/>
        <Route path="Mantenimiento/Boveda" element={<Boveda/>}/>
        <Route path="Mantenimiento/BovedaTransportadora" element={<BovedaTransportadora/>}/>
        <Route path="Mantenimiento/Feriado" element={<Feriado/>}/>
        <Route path="Reportes/FlujoCajaOperativo" element={<FlujoCajaOperativo />}/>
        <Route path="Reportes/FlujoCajaOperativoEstadistico" element={<FlujoCajaOperativoEstadistico />}/>
        <Route path="Reportes/PosicionDiaria" element={<PosicionDiaria />}/>
        <Route path="Parametrizacion/Escenario" element={<Escenario/>}/>
        <Route path="Backoffice/EntidadFinanciera" element={<EntidadFinanciera/>}/>
        <Route path="GestionRiesgo/MantenimientoCuposOficina" element={<GestionRiesgo/>}/>
        <Route path="Datos/CargarDatos" element={<CargarDatos/>}/>
        <Route path="Datos/CargarEstructuras" element={<CargarEstructuras/>}/>
        <Route path="Datos/CargarBalances" element={<CargarBalances/>}/>

      </Route>
      {/* Catch-all para cualquier ruta no encontrada */}
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
};
export default AppRoutes;
