import { Search, Bell, User, Menu } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import extraService, { NotificacionItem } from "@/services/extra.service";
import { useSidebar } from "./SidebarContext";

const POLL_INTERVAL = 10_000; // 10 segundos

export function AppHeader() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { setMobileOpen } = useSidebar();
  const [noLeidas, setNoLeidas] = useState(0);
  const [preview, setPreview] = useState<NotificacionItem[]>([]);

  const fetchPreview = useCallback(async () => {
    try {
      const { notificaciones } = await extraService.getNotificaciones();
      setPreview(notificaciones.filter((n) => !n.leido).slice(0, 4));
      setNoLeidas(notificaciones.filter((n) => !n.leido).length);
    } catch {
      // silencioso
    }
  }, []);

  useEffect(() => {
    fetchPreview(); // Cargar inmediatamente al montar
    const interval = setInterval(fetchPreview, POLL_INTERVAL);
    
    const handleUpdate = () => {
      fetchPreview(); // Recargar con datos frescos
    };
    window.addEventListener('notificaciones-actualizadas', handleUpdate);

    return () => {
      clearInterval(interval);
      window.removeEventListener('notificaciones-actualizadas', handleUpdate);
    };
  }, [fetchPreview]);

  return (
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-30">
      <div className="flex items-center justify-between h-full px-3 md:px-6 gap-3">
        
        {/* Hamburger — solo en mobile */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden flex-shrink-0"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </Button>

        {/* Búsqueda — oculta en mobile xs, visible desde sm */}
        <div className="hidden sm:flex flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar empresa, reporte..."
              className="pl-10 bg-muted/50"
            />
          </div>
        </div>

        {/* Spacer en mobile cuando no hay buscador */}
        <div className="flex-1 sm:hidden" />

        {/* Acciones */}
        <div className="flex items-center gap-1 md:gap-3 flex-shrink-0">
          <ThemeToggle />

          {/* Notificaciones */}
          <DropdownMenu onOpenChange={(open) => { if (open) fetchPreview(); }}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="w-5 h-5" />
                {noLeidas > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive">
                    {noLeidas > 9 ? "9+" : noLeidas}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Notificaciones</span>
                {noLeidas > 0 && (
                  <Badge variant="destructive" className="text-xs">{noLeidas} nuevas</Badge>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-80 overflow-y-auto">
                {preview.length === 0 ? (
                  <div className="p-4 text-sm text-muted-foreground text-center">
                    Sin notificaciones nuevas
                  </div>
                ) : (
                  preview.map((n) => (
                    <DropdownMenuItem
                      key={n.notificacion_id}
                      className="flex flex-col items-start gap-0.5 p-3 cursor-pointer"
                      onClick={() => {
                        if (n.accion_url) navigate(n.accion_url);
                        else navigate("/notificaciones");
                      }}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <div className="font-medium text-sm truncate flex-1">{n.titulo}</div>
                        {n.prioridad === "Alta" && (
                          <Badge variant="destructive" className="text-xs flex-shrink-0">Urgente</Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground line-clamp-1">{n.mensaje}</div>
                      <div className="text-xs text-muted-foreground">{n.tiempo_relativo}</div>
                    </DropdownMenuItem>
                  ))
                )}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-center justify-center text-primary font-medium"
                onClick={() => {
                  navigate("/notificaciones");
                  setTimeout(() => window.dispatchEvent(new Event('notificaciones-actualizadas')), 100);
                }}
              >
                Ver todas las notificaciones
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Menu de Usuario */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2 px-2 md:px-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 flex-shrink-0">
                  <User className="w-4 h-4 text-primary" />
                </div>
                <div className="hidden lg:flex flex-col items-start">
                  <span className="text-sm font-medium">
                    {user ? `${user.nombre} ${user.apellido}` : "Usuario"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {user?.rol || "Auditor"}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/perfil")}>Perfil</DropdownMenuItem>
              {/* <DropdownMenuItem onClick={() => navigate("/configuracion")}>Configuracion</DropdownMenuItem> */}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/ayuda")}>Ayuda</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
