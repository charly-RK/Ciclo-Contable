import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle,
  AlertTriangle,
  Info,
  FileText,
  Settings,
  Trash2,
  Check,
  MoreHorizontal,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import extraService, { NotificacionItem } from "@/services/extra.service";

const getNotificationIcon = (tipo: string) => {
  switch (tipo) {
    case "alerta_fraude":
      return AlertTriangle;
    case "analisis":
      return CheckCircle;
    case "report":
      return FileText;
    case "system":
      return Settings;
    default:
      return Info;
  }
};

const getNotificationColor = (tipo: string, prioridad: string) => {
  if (tipo === "alerta_fraude") return "text-destructive bg-destructive/10";
  if (prioridad === "Alta") return "text-yellow-600 bg-yellow-100";
  return "text-primary bg-primary/10";
};

export default function Notifications() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("all");
  const [notifList, setNotifList] = useState<NotificacionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const cargarNotificaciones = async (silencioso = false) => {
    try {
      if (!silencioso) setLoading(true);
      const data = await extraService.getNotificaciones();
      setNotifList(data?.notificaciones ?? []);
    } catch {
      if (!silencioso) toast({ title: "Error", description: "No se pudieron cargar las notificaciones", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarNotificaciones();

    const interval = setInterval(() => cargarNotificaciones(true), 10000); // Polling cada 10 segundos

    // Recargar cuando se vuelve a esta pestaña o se dispara el evento
    const handleUpdate = () => cargarNotificaciones(true);
    window.addEventListener('notificaciones-actualizadas', handleUpdate);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) cargarNotificaciones(true);
    });

    return () => {
      clearInterval(interval);
      window.removeEventListener('notificaciones-actualizadas', handleUpdate);
    };
  }, []);

  const marcarLeida = async (id: number) => {
    try {
      await extraService.marcarLeida(id);
      setNotifList((prev) =>
        prev.map((n) => (n.notificacion_id === id ? { ...n, leido: true } : n))
      );
      window.dispatchEvent(new Event('notificaciones-actualizadas'));
    } catch {
      toast({ title: "Error", description: "No se pudo marcar como leida", variant: "destructive" });
    }
  };

  const marcarTodasLeidas = async () => {
    try {
      await extraService.marcarTodasLeidas();
      setNotifList((prev) => prev.map((n) => ({ ...n, leido: true })));
      toast({ title: "Listo", description: "Todas las notificaciones marcadas como leidas" });
      window.dispatchEvent(new Event('notificaciones-actualizadas'));
    } catch {
      toast({ title: "Error", description: "No se pudo completar la accion", variant: "destructive" });
    }
  };

  const eliminar = async (id: number) => {
    try {
      await extraService.eliminarNotificacion(id);
      setNotifList((prev) => prev.filter((n) => n.notificacion_id !== id));
      window.dispatchEvent(new Event('notificaciones-actualizadas'));
    } catch {
      toast({ title: "Error", description: "No se pudo eliminar la notificacion", variant: "destructive" });
    }
  };

  const unreadCount = notifList.filter((n) => !n.leido).length;
  const alertCount = notifList.filter((n) => n.tipo_notificacion === "alerta_fraude" && !n.leido).length;

  const filtered = notifList.filter((n) => {
    if (activeTab === "all") return true;
    if (activeTab === "unread") return !n.leido;
    if (activeTab === "alerts") return n.tipo_notificacion === "alerta_fraude";
    return true;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginadas = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Notificaciones</h1>
          <p className="text-muted-foreground mt-1 text-sm">Centro de notificaciones y alertas del sistema</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={marcarTodasLeidas} className="flex-shrink-0 mt-1">
            <Check className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Marcar todo </span>leído
          </Button>
        )}
      </div>

      {/* Tarjetas — 3 columnas compactas en mobile */}
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/10">
              <Bell className="w-4 h-4 md:w-5 md:h-5 text-primary" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{unreadCount}</p>
            <p className="text-xs text-muted-foreground leading-tight">Sin Leer</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-destructive/10">
              <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 text-destructive" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{alertCount}</p>
            <p className="text-xs text-muted-foreground leading-tight">Alertas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-green-100">
              <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-green-600" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{notifList.length - unreadCount}</p>
            <p className="text-xs text-muted-foreground leading-tight">Leídas</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">Todas ({notifList.length})</TabsTrigger>
          <TabsTrigger value="unread">Sin leer ({unreadCount})</TabsTrigger>
          <TabsTrigger value="alerts">Alertas</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : paginadas.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">No hay notificaciones</div>
              ) : (
                <div className="divide-y divide-border">
                  {paginadas.map((n) => {
                    const Icon = getNotificationIcon(n.tipo_notificacion);
                    const colorClass = getNotificationColor(n.tipo_notificacion, n.prioridad);
                    return (
                      <div
                        key={n.notificacion_id}
                        className={`flex items-start gap-4 p-4 hover:bg-muted/50 transition-colors ${!n.leido ? "bg-primary/5" : ""}`}
                      >
                        <div className={`p-2 rounded-lg ${colorClass}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className={`font-medium ${!n.leido ? "text-foreground" : "text-muted-foreground"}`}>
                              {n.titulo}
                            </h4>
                            {!n.leido && <div className="w-2 h-2 rounded-full bg-primary" />}
                            {n.prioridad === "Alta" && (
                              <Badge variant="destructive" className="text-xs">Urgente</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-1">{n.mensaje}</p>
                          <div className="flex items-center gap-2">
                            <p className="text-xs text-muted-foreground">{n.tiempo_relativo}</p>
                            {n.accion_url && (
                              <Button
                                variant="link"
                                size="sm"
                                className="h-auto p-0 text-xs"
                                onClick={() => navigate(n.accion_url!)}
                              >
                                Ver detalle
                              </Button>
                            )}
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {!n.leido && (
                              <DropdownMenuItem onClick={() => marcarLeida(n.notificacion_id)}>
                                <Check className="w-4 h-4 mr-2" />
                                Marcar como leida
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => eliminar(n.notificacion_id)}
                              className="text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="p-4 border-t flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
                  <p className="text-sm text-muted-foreground">
                    Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filtered.length)} de {filtered.length} notificaciones
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Siguiente
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
