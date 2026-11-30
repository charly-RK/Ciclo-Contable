import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Eye,
  CheckCircle,
  AlertCircle,
  Building2,
  Loader2,
  RefreshCw,
  BarChart3,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import extraService, { AlertaItem } from "@/services/extra.service";

const getSeverityConfig = (severity: string) => {
  switch (severity) {
    case "critical":
      return { color: "text-red-600", bg: "bg-red-500/10", badge: "bg-red-100 text-red-700 border-red-300", label: "Crítico" };
    case "high":
      return { color: "text-red-500", bg: "bg-red-400/10", badge: "bg-red-100 text-red-600 border-red-300", label: "Alto" };
    case "medium":
      return { color: "text-orange-500", bg: "bg-orange-500/10", badge: "bg-orange-100 text-orange-700 border-orange-300", label: "Medio" };
    default:
      return { color: "text-green-600", bg: "bg-green-500/10", badge: "bg-green-100 text-green-700 border-green-300", label: "Bajo" };
  }
};

const getStatusConfig = (status: string) => {
  switch (status) {
    case "abierta":
      return { icon: AlertCircle, color: "text-destructive", label: "Abierta" };
    case "investigando":
      return { icon: Eye, color: "text-yellow-600", label: "Investigando" };
    case "resuelta":
      return { icon: CheckCircle, color: "text-green-600", label: "Resuelta" };
    default:
      return { icon: AlertCircle, color: "text-muted-foreground", label: "Abierta" };
  }
};

export default function Alerts() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("all");
  const [alertas, setAlertas] = useState<AlertaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const cargarAlertas = async () => {
    try {
      setLoading(true);
      const { alertas } = await extraService.getAlertas();
      setAlertas(alertas);
    } catch (err) {
      toast({ title: "Error", description: "No se pudieron cargar las alertas", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarAlertas();
  }, []);

  const cambiarEstado = async (resultadoId: number, nuevoEstado: string) => {
    try {
      setUpdatingId(resultadoId);
      await extraService.actualizarEstadoAlerta(resultadoId, nuevoEstado);
      setAlertas((prev) =>
        prev.map((a) =>
          a.resultado_id === resultadoId ? { ...a, estado_alerta: nuevoEstado as any } : a
        )
      );
      toast({ title: "Estado actualizado", description: `Alerta marcada como: ${nuevoEstado}` });
    } catch {
      toast({ title: "Error", description: "No se pudo actualizar el estado", variant: "destructive" });
    } finally {
      setUpdatingId(null);
    }
  };

  const filtradas = alertas.filter((a) => {
    if (activeTab === "all") return true;
    if (activeTab === "open") return a.estado_alerta === "abierta";
    if (activeTab === "investigating") return a.estado_alerta === "investigando";
    if (activeTab === "resolved") return a.estado_alerta === "resuelta";
    return true;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  const totalPages = Math.ceil(filtradas.length / itemsPerPage);
  const paginadas = filtradas.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const criticas = alertas.filter((a) => a.severity === "critical").length;
  const abiertas = alertas.filter((a) => a.estado_alerta === "abierta").length;
  const investigando = alertas.filter((a) => a.estado_alerta === "investigando").length;
  const resueltas = alertas.filter((a) => a.estado_alerta === "resuelta").length;
  const tasaResolucion = alertas.length > 0 ? Math.round((resueltas / alertas.length) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Panel de Alertas</h1>
          <p className="text-muted-foreground mt-1 text-sm">Casos sospechosos y alertas de fraude detectadas</p>
        </div>
      </div>

      {/* Estadisticas — siempre 4 columnas, compactas en mobile */}
      <div className="grid grid-cols-4 gap-2 md:gap-4">
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-destructive/10">
              <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 text-destructive" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{loading ? "-" : criticas}</p>
            <p className="text-xs text-muted-foreground leading-tight">Críticas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-yellow-100">
              <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-yellow-600" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{loading ? "-" : abiertas}</p>
            <p className="text-xs text-muted-foreground leading-tight">Abiertas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/10">
              <Eye className="w-4 h-4 md:w-5 md:h-5 text-primary" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{loading ? "-" : investigando}</p>
            <p className="text-xs text-muted-foreground leading-tight">Investig.</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-green-100">
              <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-green-600" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{loading ? "-" : `${tasaResolucion}%`}</p>
            <p className="text-xs text-muted-foreground leading-tight">Resolución</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">Todas ({alertas.length})</TabsTrigger>
          <TabsTrigger value="open">Abiertas ({abiertas})</TabsTrigger>
          <TabsTrigger value="investigating">Investigando ({investigando})</TabsTrigger>
          <TabsTrigger value="resolved">Resueltas ({resueltas})</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : paginadas.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              No hay alertas en esta categoria
            </div>
          ) : (
            <div className="space-y-4">
              {paginadas.map((alerta) => {
                const severity = getSeverityConfig(alerta.severity);
                const status = getStatusConfig(alerta.estado_alerta);
                const StatusIcon = status.icon;
                const pct = Math.round(alerta.probabilidad_fraude * 100);
                const isUpdating = updatingId === alerta.resultado_id;

                return (
                  <Card key={alerta.resultado_id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-3 md:p-5">
                      {/* Fila 1: icono + nombre + badge + estado */}
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-xl flex-shrink-0 ${severity.bg}`}>
                          <AlertTriangle className={`w-4 h-4 md:w-5 md:h-5 ${severity.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                                <h3 className="font-semibold text-sm text-foreground uppercase truncate max-w-[160px] sm:max-w-none">
                                  {alerta.nombre_archivo || "Archivo Desconocido"}
                                </h3>
                                <Badge className={`border text-xs py-0 h-4 ${severity.badge}`}>
                                  {severity.label}
                                </Badge>
                              </div>
                              <p className="text-xs font-medium text-primary truncate">{alerta.empresa}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Riesgo: {pct}% • {new Date(alerta.analizado_en).toLocaleDateString("es-EC")}
                              </p>
                            </div>
                            {/* Estado — visible en desktop */}
                            <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
                              <StatusIcon className={`w-4 h-4 ${status.color}`} />
                              <span className={`text-xs font-medium ${status.color}`}>{status.label}</span>
                            </div>
                          </div>

                          {/* Indicadores */}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {alerta.liquidez_corriente !== null && (
                              <Badge variant="secondary" className="text-xs py-0 h-5">
                                Liquidez: {alerta.liquidez_corriente?.toFixed(2)}
                              </Badge>
                            )}
                            {alerta.nivel_endeudamiento !== null && (
                              <Badge variant="secondary" className="text-xs py-0 h-5">
                                Endeud.: {((alerta.nivel_endeudamiento ?? 0) * 100).toFixed(1)}%
                              </Badge>
                            )}
                          </div>

                          {/* Barra de riesgo + botones */}
                          <div className="flex items-center justify-between gap-3 mt-2 flex-wrap">
                            <div className="flex items-center gap-2 min-w-[100px]">
                              <Progress
                                value={pct}
                                className={`h-1.5 flex-1 w-20 ${pct >= 70 ? "[&>div]:bg-red-500" : pct >= 30 ? "[&>div]:bg-orange-500" : "[&>div]:bg-green-500"}`}
                              />
                              <span className="text-xs font-semibold w-8">{pct}%</span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs"
                                onClick={() => navigate(`/analisis/resultado/${alerta.carga_id}`)}
                              >
                                <BarChart3 className="w-3.5 h-3.5 mr-1" />
                                <span className="hidden sm:inline">Ver </span>Análisis
                              </Button>

                              {alerta.estado_alerta === "abierta" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isUpdating}
                                  onClick={() => cambiarEstado(alerta.resultado_id, "investigando")}
                                  className="h-7 px-2 text-xs text-yellow-700 border-yellow-400 hover:bg-yellow-50"
                                >
                                  {isUpdating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
                                  <span className="hidden sm:inline ml-1">Investigar</span>
                                </Button>
                              )}

                              {alerta.estado_alerta === "investigando" && (
                                <Button
                                  size="sm"
                                  disabled={isUpdating}
                                  onClick={() => cambiarEstado(alerta.resultado_id, "resuelta")}
                                  className="h-7 px-2 text-xs bg-green-600 hover:bg-green-700 text-white"
                                >
                                  {isUpdating ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                                  <span className="hidden sm:inline ml-1">Resolver</span>
                                </Button>
                              )}

                              {alerta.estado_alerta === "resuelta" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={isUpdating}
                                  onClick={() => cambiarEstado(alerta.resultado_id, "abierta")}
                                  className="h-7 px-2 text-xs text-muted-foreground"
                                >
                                  Reabrir
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="p-4 border-t flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
              <p className="text-sm text-muted-foreground">
                Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filtradas.length)} de {filtradas.length} alertas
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
