import { useLocation, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Upload,
  Building2,
  History,
  AlertTriangle,
  FileText,
  Settings,
  Users,
  ClipboardList,
  Bell,
  HelpCircle,
  Shield,
  Brain,
  LogOut,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  BarChart3,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSidebar } from "./SidebarContext";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import extraService from "@/services/extra.service";

import { ROUTE_PERMISSIONS } from "@/config/roles";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  allowedRoles?: string[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navigation: NavGroup[] = [
  {
    label: "Principal",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard, allowedRoles: ROUTE_PERMISSIONS['/dashboard'] },
      { title: "Cargar Datos", href: "/cargar", icon: Upload, allowedRoles: ROUTE_PERMISSIONS['/cargar'] },
      { title: "Empresas", href: "/empresas", icon: Building2, allowedRoles: ROUTE_PERMISSIONS['/empresas'] },
      { title: "Analisis", href: "/analisis", icon: TrendingUp, allowedRoles: ROUTE_PERMISSIONS['/analisis'] },
      { title: "Historial", href: "/historial", icon: History, allowedRoles: ROUTE_PERMISSIONS['/historial'] },
      { title: "Alertas", href: "/alertas", icon: AlertTriangle, allowedRoles: ROUTE_PERMISSIONS['/alertas'] },
    ],
  },
  {
    label: "Reportes",
    items: [
      { title: "Reportes", href: "/reportes", icon: FileText, allowedRoles: ROUTE_PERMISSIONS['/reportes'] },
      { title: "Bitacora", href: "/audit-log", icon: ClipboardList, allowedRoles: ROUTE_PERMISSIONS['/audit-log'] },
    ],
  },
  {
    label: "Sistema",
    items: [
      { title: "Usuarios", href: "/usuarios", icon: Users, allowedRoles: ROUTE_PERMISSIONS['/usuarios'] },
      { title: "Notificaciones", href: "/notificaciones", icon: Bell, allowedRoles: ROUTE_PERMISSIONS['/notificaciones'] },
      { title: "Ayuda", href: "/ayuda", icon: HelpCircle, allowedRoles: ROUTE_PERMISSIONS['/ayuda'] },
    ],
  },
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  const { user, logout } = useAuth();
  const [alertasBadge, setAlertasBadge] = useState(0);
  const [notifBadge, setNotifBadge] = useState(0);

  const isActive = (href: string) => location.pathname === href;

  // Cerrar sidebar en mobile al cambiar de ruta
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Carga dinamica de badges cada 30 seg
  useEffect(() => {
    const fetchBadges = async () => {
      try {
        const [alertasData, noLeidas] = await Promise.all([
          extraService.getAlertas(),
          extraService.getNoLeidas(),
        ]);
        const activas = alertasData.alertas.filter(
          (a) => a.estado_alerta === 'abierta' || a.estado_alerta === 'investigando'
        ).length;
        setAlertasBadge(activas);
        setNotifBadge(noLeidas);
      } catch {
        // silencioso
      }
    };
    fetchBadges();
    const interval = setInterval(fetchBadges, 30_000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    logout();
    sessionStorage.removeItem('welcomeShown');
    navigate("/login");
  };

  // En mobile: sidebar como overlay deslizante
  // En desktop: sidebar fijo con ancho colapsable
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <>
      {/* Overlay oscuro en mobile cuando está abierto */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar menú"
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 flex flex-col h-screen gradient-sidebar border-r border-sidebar-border transition-all duration-300 z-40",
          // Desktop: ancho según collapsed
          "md:translate-x-0",
          collapsed ? "md:w-16" : "md:w-64",
          // Mobile: siempre w-64 pero deslizante
          "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Logo + botón cerrar en mobile */}
        <div className="flex items-center h-16 px-4 border-b border-sidebar-border">
          <Link to="/dashboard" className="flex items-center gap-3 flex-1">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg gradient-primary shadow-glow flex-shrink-0">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            {/* En desktop colapsado, ocultar texto. En mobile siempre mostrar */}
            {(!collapsed || mobileOpen) && (
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-sidebar-foreground">
                  Ciclo Contable
                </span>
                <span className="text-xs text-sidebar-foreground/60">
                  Detección de fraude
                </span>
              </div>
            )}
          </Link>
          {/* Botón X solo en mobile */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent flex-shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Navegacion */}
        <ScrollArea className="flex-1 py-4">
          <nav className="px-2 space-y-6">
            {navigation.map((group) => (
              <div key={group.label}>
                {/* Mostrar label si: expandido en desktop, o en mobile */}
                {(!collapsed || mobileOpen) && (
                  <h4 className="px-3 mb-2 text-xs font-semibold tracking-wider uppercase text-sidebar-foreground/50">
                    {group.label}
                  </h4>
                )}
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    if (item.allowedRoles && user?.rol && !item.allowedRoles.includes(user.rol)) {
                      return null;
                    }

                    const Icon = item.icon;
                    const active = isActive(item.href);
                    const dynamicBadge =
                      item.href === '/alertas' ? (alertasBadge > 0 ? alertasBadge : undefined)
                      : item.href === '/notificaciones' ? (notifBadge > 0 ? notifBadge : undefined)
                      : undefined;

                    // En desktop colapsado (y NO mobile): solo iconos con tooltip
                    const isIconOnly = collapsed && !mobileOpen;

                    const linkContent = (
                      <Link
                        to={item.href}
                        className={cn(
                          "flex items-center gap-3 rounded-lg text-sm font-medium transition-all duration-200",
                          isIconOnly ? "justify-center px-2 py-2.5" : "px-3 py-2.5",
                          active
                            ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-glow"
                            : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                        )}
                      >
                        <Icon className={cn("w-5 h-5 flex-shrink-0")} />
                        {!isIconOnly && (
                          <>
                            <span className="flex-1">{item.title}</span>
                            {dynamicBadge && (
                              <span className="flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-destructive text-destructive-foreground">
                                {dynamicBadge > 9 ? '9+' : dynamicBadge}
                              </span>
                            )}
                          </>
                        )}
                        {/* Badge en modo icono */}
                        {isIconOnly && dynamicBadge && (
                          <span className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 text-xs font-semibold rounded-full bg-destructive text-destructive-foreground">
                            {dynamicBadge > 9 ? '9+' : dynamicBadge}
                          </span>
                        )}
                      </Link>
                    );

                    if (isIconOnly) {
                      return (
                        <li key={item.href} className="relative">
                          <Tooltip delayDuration={0}>
                            <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                            <TooltipContent side="right" className="flex items-center gap-2">
                              {item.title}
                              {dynamicBadge && (
                                <span className="flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-destructive text-destructive-foreground">
                                  {dynamicBadge > 9 ? '9+' : dynamicBadge}
                                </span>
                              )}
                            </TooltipContent>
                          </Tooltip>
                        </li>
                      );
                    }

                    return <li key={item.href}>{linkContent}</li>;
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </ScrollArea>

        {/* Footer */}
        <div className="border-t border-sidebar-border p-3">
          {collapsed && !mobileOpen ? (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="w-full text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Cerrar Sesión</TooltipContent>
            </Tooltip>
          ) : (
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
            >
              <LogOut className="w-5 h-5" />
              Cerrar Sesión
            </Button>
          )}
        </div>

        {/* Collapse Toggle — solo en desktop (md+) */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex absolute -right-3 top-20 w-6 h-6 rounded-full border border-border bg-background shadow-md hover:bg-accent"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </Button>
      </aside>
    </>
  );
}
