import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ROUTE_PERMISSIONS } from "@/config/roles";
import { AppLayout } from "@/components/layout/AppLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ActivarCuenta from "./pages/ActivarCuenta";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Carga";
import Companies from "./pages/Empresas";
import Analisis from "./pages/Analisis";
import DetalleFinanciero from "./pages/DetalleFinanciero";
import DetalleAnalisis from "./pages/DetalleAnalisis";
import History from "./pages/Historial";
import Compare from "./pages/Comparar";
import Alerts from "./pages/Alertas";
import MLExplain from "./pages/MLExplain";
import Reports from "./pages/Reportes";
import AuditLog from "./pages/AuditoriaLog";
import Users from "./pages/Usuarios";
import Settings from "./pages/Configuraciones";
import Notifications from "./pages/Notificaciones";
import Help from "./pages/Ayuda";
import Profile from "./pages/Perfil";
import IndicadoresDetalle from "./pages/IndicadoresDetalle";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider defaultTheme="light" storageKey="fintech-theme">
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Rutas Públicas */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/activar" element={<ActivarCuenta />} />

              {/* Rutas Protegidas con Layout */}
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/dashboard']}>
                    <Dashboard />
                  </ProtectedRoute>
                } />
                <Route path="/cargar" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/cargar']}>
                    <Upload />
                  </ProtectedRoute>
                } />
                <Route path="/empresas" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/empresas']}>
                    <Companies />
                  </ProtectedRoute>
                } />
                <Route path="/empresas/:empresaId/carga/:cargaId" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/empresas']}>
                    <DetalleFinanciero />
                  </ProtectedRoute>
                } />
                <Route path="/analisis" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/analisis']}>
                    <Analisis />
                  </ProtectedRoute>
                } />
                <Route path="/analisis/resultado/:cargaId" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/analisis']}>
                    <DetalleAnalisis />
                  </ProtectedRoute>
                } />
                <Route path="/historial" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/historial']}>
                    <History />
                  </ProtectedRoute>
                } />
                <Route path="/alertas" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/alertas']}>
                    <Alerts />
                  </ProtectedRoute>
                } />
                <Route path="/reportes" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/reportes']}>
                    <Reports />
                  </ProtectedRoute>
                } />
                <Route path="/audit-log" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/audit-log']}>
                    <AuditLog />
                  </ProtectedRoute>
                } />
                <Route path="/usuarios" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/usuarios']}>
                    <Users />
                  </ProtectedRoute>
                } />
                {/* <Route path="/configuracion" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/configuracion']}>
                    <Settings />
                  </ProtectedRoute>
                } /> */}
                <Route path="/notificaciones" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/notificaciones']}>
                    <Notifications />
                  </ProtectedRoute>
                } />
                <Route path="/ayuda" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/ayuda']}>
                    <Help />
                  </ProtectedRoute>
                } />
                <Route path="/perfil" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/perfil']}>
                    <Profile />
                  </ProtectedRoute>
                } />
                <Route path="/indicadores/:cargaId" element={
                  <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/analisis']}>
                    <IndicadoresDetalle />
                  </ProtectedRoute>
                } />
              </Route>

              {/* Redirecciones */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              {/* 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
