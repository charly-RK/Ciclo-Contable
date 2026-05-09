import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowUpRight,
  Shield,
  TrendingUp,
  BarChart3,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import extraService, { DashboardStats } from "@/services/extra.service";

// Grafica de pastel SVG simple sin librerías externas
function PieChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  if (total === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
        Sin datos disponibles
      </div>
    );
  }

  const cx = 80;
  const cy = 80;
  const r = 70;

  // Genera el string SVG del path para un segmento dado su angulo de inicio y porcentaje
  const buildPath = (startPct: number, pct: number, color: string, key: number) => {
    if (pct <= 0) return null;

    // Si el segmento es 100% dibujamos dos semicirculos para evitar el arco degenerado
    if (pct >= 1) {
      const top = { x: cx, y: cy - r };
      const bot = { x: cx, y: cy + r };
      return (
        <g key={key}>
          <path
            d={`M${cx},${cy} L${top.x},${top.y} A${r},${r} 0 0,1 ${bot.x},${bot.y} Z`}
            fill={color} stroke="white" strokeWidth="2"
          />
          <path
            d={`M${cx},${cy} L${bot.x},${bot.y} A${r},${r} 0 0,1 ${top.x},${top.y} Z`}
            fill={color} stroke="white" strokeWidth="2"
          />
        </g>
      );
    }

    const startAngle = startPct * 2 * Math.PI - Math.PI / 2;
    const endAngle = (startPct + pct) * 2 * Math.PI - Math.PI / 2;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = pct > 0.5 ? 1 : 0;

    return (
      <path
        key={key}
        d={`M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${largeArc},1 ${x2},${y2} Z`}
        fill={color} stroke="white" strokeWidth="2"
      />
    );
  };

  let cumulative = 0;
  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 160 160" className="w-40 h-40 flex-shrink-0">
        {segments.map((seg, i) => {
          const pct = seg.value / total;
          const el = buildPath(cumulative, pct, seg.color, i);
          cumulative += pct;
          return el;
        })}
        {/* Circulo central (donut hole) */}
        <circle cx={cx} cy={cy} r={28} fill="white" className="dark:fill-card" />
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="14" fontWeight="bold" fill="currentColor">
          {total}
        </text>
        <text x={cx} y={cy + 11} textAnchor="middle" fontSize="9" fill="#888">
          total
        </text>
      </svg>
      <div className="space-y-2">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center gap-2 text-sm">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: seg.color }} />
            <span className="text-muted-foreground">{seg.label}</span>
            <span className="font-semibold ml-auto">{seg.value}</span>
            <span className="text-muted-foreground text-xs">
              ({total > 0 ? ((seg.value / total) * 100).toFixed(0) : 0}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [welcomeShown, setWelcomeShown] = useState(false);

  const cargarStats = useCallback(async () => {
    try {
      setLoading(true);
      const data = await extraService.getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error("Error cargando dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarStats();
    if (user && !welcomeShown && !sessionStorage.getItem("welcomeShown")) {
      toast({ title: "Bienvenido", description: `Hola ${user.nombre} ${user.apellido}`, duration: 4000 });
      setWelcomeShown(true);
      sessionStorage.setItem("welcomeShown", "true");
    }
  }, [user]);

  // Auto-actualizar cada 60 segundos
  useEffect(() => {
    const interval = setInterval(cargarStats, 60000);
    return () => clearInterval(interval);
  }, [cargarStats]);

  const r = stats?.resumen;

  const tarjetas = [
    {
      title: "Empresas Registradas",
      value: r?.total_empresas ?? 0,
      icon: Building2,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "Alertas Activas",
      value: r?.alertas_activas ?? 0,
      icon: AlertTriangle,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
    },
    {
      title: "Analisis Completados",
      value: r?.total_analisis ?? 0,
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      title: "Sin Analizar",
      value: r?.sin_analizar ?? 0,
      icon: Clock,
      color: "text-yellow-600",
      bgColor: "bg-yellow-100",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Dashboard Ejecutivo</h1>
          <p className="text-muted-foreground mt-1 text-sm">Resumen de analisis financiero y deteccion de fraude</p>
        </div>
      </div>

      {/* Tarjetas de estadisticas — siempre 4 columnas, compactas en mobile */}
      <div className="grid grid-cols-4 gap-2 md:gap-4">
        {tarjetas.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="hover-lift">
              <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
                <div className={`p-1.5 md:p-3 rounded-xl ${stat.bgColor}`}>
                  <Icon className={`w-4 h-4 md:w-6 md:h-6 ${stat.color}`} />
                </div>
                {loading ? (
                  <div className="h-6 w-10 bg-muted animate-pulse rounded" />
                ) : (
                  <p className="text-lg md:text-3xl font-bold text-foreground leading-tight">{stat.value}</p>
                )}
                <p className="text-xs text-muted-foreground leading-tight">{stat.title}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Graficas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pastel: Distribucion de resultados */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Distribucion de Resultados
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <PieChart
                segments={[
                  { label: "Alto Riesgo (Fraude)", value: r?.riesgo_alto ?? 0, color: "#ef4444" },
                  { label: "Riesgo Medio", value: r?.riesgo_medio ?? 0, color: "#f59e0b" },
                  { label: "Sin riesgo", value: r?.riesgo_bajo ?? 0, color: "#22c55e" },
                  { label: "Sin analizar", value: r?.sin_analizar ?? 0, color: "#94a3b8" },
                ]}
              />
            )}
          </CardContent>
        </Card>

        {/* Barras: Top empresas de mayor riesgo */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-destructive" />
              Empresas con Mayor Riesgo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-8 bg-muted animate-pulse rounded" />
                ))}
              </div>
            ) : stats?.top_riesgo.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                No hay analisis disponibles aun
              </p>
            ) : (
              stats?.top_riesgo.map((item, i) => {
                const pct = Math.round(item.max_probabilidad * 100);
                const barColor =
                  pct >= 70 ? "[&>div]:bg-destructive" : pct >= 30 ? "[&>div]:bg-yellow-500" : "[&>div]:bg-green-500";
                return (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium truncate max-w-[180px]">{item.empresa}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {item.total_analisis} analisis
                        </span>
                        <span
                          className={`font-bold text-sm ${pct >= 70 ? "text-destructive" : pct >= 30 ? "text-yellow-600" : "text-green-600"}`}
                        >
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <Progress value={pct} className={`h-2 ${barColor}`} />
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Analisis recientes + Alertas activas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Analisis recientes */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Analisis Recientes
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate("/analisis")}>
              Ver todos
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}
              </div>
            ) : stats?.analisis_recientes.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No hay analisis aun</p>
            ) : (
              <div className="space-y-3">
                {stats?.analisis_recientes.slice(0, 4).map((a) => {
                  const pct = Math.round(a.probabilidad_fraude * 100);
                  const riskLabel = pct >= 70 ? "Alto Riesgo" : pct >= 30 ? "Riesgo Medio" : "Bajo Riesgo";
                  const badgeVariant = pct >= 70 ? "destructive" : "outline";
                  const badgeClass = pct >= 70 ? "" : pct >= 30 ? "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/20 dark:text-yellow-400" : "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/20 dark:text-green-400";
                  return (
                    <div
                      key={a.resultado_id}
                      className="flex items-center gap-4 p-3 rounded-lg bg-muted/40 hover:bg-muted/70 cursor-pointer transition-colors"
                      onClick={() => navigate(`/analisis/resultado/${a.carga_id}`)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-medium text-sm truncate">{a.empresa}</span>
                          <Badge
                            variant={badgeVariant}
                            className={`text-xs ${badgeClass}`}
                          >
                            {riskLabel}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(a.analizado_en).toLocaleDateString("es-EC", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <div className="w-20 text-right">
                        <div className={`text-sm font-bold ${pct >= 70 ? "text-destructive" : pct >= 30 ? "text-yellow-600" : "text-green-600"}`}>
                          {pct}%
                        </div>
                        <Progress
                          value={pct}
                          className={`h-1.5 mt-1 ${pct >= 70 ? "[&>div]:bg-destructive" : pct >= 30 ? "[&>div]:bg-yellow-500" : "[&>div]:bg-green-500"}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Resumen rapido */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Resumen de Seguridad
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-muted animate-pulse rounded" />)}
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                  <div className="text-sm">
                    <div className="font-semibold text-destructive">Alertas Criticas</div>
                    <div className="text-xs text-muted-foreground">Riesgo &gt;= 70%</div>
                  </div>
                  <div className="text-2xl font-bold text-destructive">
                    {stats?.analisis_recientes.filter((a) => a.probabilidad_fraude >= 0.7).length ?? 0}
                  </div>
                </div>
                <div className="flex justify-between items-center p-3 rounded-lg bg-yellow-50 border border-yellow-200 dark:bg-yellow-900/10 dark:border-yellow-900/30">
                  <div className="text-sm">
                    <div className="font-semibold text-yellow-700 dark:text-yellow-500">Riesgo Medio</div>
                    <div className="text-xs text-muted-foreground">Riesgo 30-69%</div>
                  </div>
                  <div className="text-2xl font-bold text-yellow-600">
                    {stats?.analisis_recientes.filter((a) => a.probabilidad_fraude >= 0.3 && a.probabilidad_fraude < 0.7).length ?? 0}
                  </div>
                </div>
                <div className="flex justify-between items-center p-3 rounded-lg bg-green-50 border border-green-200 dark:bg-green-900/10 dark:border-green-900/30">
                  <div className="text-sm">
                    <div className="font-semibold text-green-700 dark:text-green-500">Sin Riesgo</div>
                    <div className="text-xs text-muted-foreground">Riesgo &lt; 30%</div>
                  </div>
                  <div className="text-2xl font-bold text-green-600">
                    {stats?.analisis_recientes.filter((a) => a.probabilidad_fraude < 0.3).length ?? 0}
                  </div>
                </div>
                <Button
                  className="w-full"
                  variant="outline"
                  onClick={() => navigate("/alertas")}
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Ver Panel de Alertas
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
