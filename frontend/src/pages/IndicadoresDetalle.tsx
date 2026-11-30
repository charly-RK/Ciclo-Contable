import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Activity,
  DollarSign,
  TrendingUp,
  Percent,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  BarChart3,
  BookOpen,
  Zap,
  BarChart2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import analisisService, { AnalisisResponse } from "@/services/analisis.service";

// ─── Tipos ────────────────────────────────────────────────────────────────────
interface Indicador {
  nombre: string;
  valor: number | null;
  unidad: "veces" | "%";
  icon: React.ComponentType<{ className?: string }>;
  semaforo: (v: number) => "verde" | "amarillo" | "rojo";
  interpretacion: (v: number) => string;
  rango: { bueno: string; aceptable: string; critico: string };
  descripcion: string;
  barNormalizer: (v: number) => number;
}

// ─── Helpers de semáforo ──────────────────────────────────────────────────────
const getSemaforoClasses = (nivel: "verde" | "amarillo" | "rojo") => {
  if (nivel === "verde")    return { badge: "bg-green-100 text-green-800 border-green-200",   dot: "bg-green-500",  text: "text-green-700",  bar: "[&>div]:bg-green-500",  icon: "text-green-600",  bg: "bg-green-50"  };
  if (nivel === "amarillo") return { badge: "bg-yellow-100 text-yellow-800 border-yellow-200",dot: "bg-yellow-500", text: "text-yellow-700", bar: "[&>div]:bg-yellow-500", icon: "text-yellow-600", bg: "bg-yellow-50" };
  return                         { badge: "bg-red-100 text-red-800 border-red-200",           dot: "bg-red-500",    text: "text-red-700",    bar: "[&>div]:bg-red-500",    icon: "text-red-600",    bg: "bg-red-50"    };
};
const getSemaforoLabel = (nivel: "verde" | "amarillo" | "rojo") =>
  nivel === "verde" ? "Saludable" : nivel === "amarillo" ? "Precaución" : "Crítico";
const getSemaforoIcon = (nivel: "verde" | "amarillo" | "rojo") =>
  nivel === "verde" ? CheckCircle : nivel === "amarillo" ? AlertTriangle : XCircle;

// ─── Resumen rápido de 1 línea ────────────────────────────────────────────────
function ResumenCard({ indicadores }: { indicadores: Indicador[]; }) {
  const disponibles = indicadores.filter((i) => i.valor !== null && i.valor !== undefined);
  const conteo = { verde: 0, amarillo: 0, rojo: 0 };
  disponibles.forEach((i) => { conteo[i.semaforo(i.valor!)]++; });

  return (
    <Card className="border-l-4 border-l-primary shadow-sm bg-white">
      <CardContent className="py-3 px-4 flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {([["verde", "Saludables"], ["amarillo", "Precaución"], ["rojo", "Críticos"]] as const).map(([nivel, label]) => (
            <div key={nivel} className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${getSemaforoClasses(nivel).dot} flex-shrink-0`} />
              <span className="text-xs sm:text-sm font-semibold text-slate-700">{conteo[nivel]} {label}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 sm:ml-auto">
          {disponibles.map((ind) => {
            const nivel = ind.semaforo(ind.valor!);
            const cl = getSemaforoClasses(nivel);
            return (
              <span key={ind.nombre} className={`text-[10px] sm:text-xs px-2 py-0.5 rounded-full border font-bold ${cl.badge} shadow-sm`}>
                {ind.nombre.split(" ")[0]}
              </span>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════════════════════════
export default function IndicadoresDetalle() {
  const { cargaId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [analisis, setAnalisis] = useState<AnalisisResponse | null>(null);

  useEffect(() => { cargarAnalisis(); }, [cargaId]);

  const cargarAnalisis = async () => {
    try {
      setLoading(true);
      const data = await analisisService.obtenerAnalisis(Number(cargaId));
      setAnalisis(data);
    } catch (error: any) {
      toast({ title: "Error", description: error.response?.data?.error || "No se pudo cargar el análisis", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!analisis) return null;

  // ─── Definición de los 6 indicadores (incluye ROE y Rotación) ──────────────
  const indicadores: Indicador[] = [
    {
      nombre: "Liquidez Corriente",
      valor: analisis.ratios.liquidez_corriente,
      unidad: "veces",
      icon: DollarSign,
      semaforo: (v) => v >= 1.5 ? "verde" : v >= 1.0 ? "amarillo" : "rojo",
      interpretacion: (v) => {
        if (v > 4.0)  return `Liquidez excesiva (${v.toFixed(2)}x). La cooperativa acumula activos corrientes muy por encima de sus obligaciones. Podría indicar fondos ociosos no invertidos.`;
        if (v >= 1.5) return `Buena liquidez (${v.toFixed(2)}x). La cooperativa tiene activos corrientes suficientes para cubrir sus deudas a corto plazo con margen de seguridad.`;
        if (v >= 1.0) return `Liquidez ajustada (${v.toFixed(2)}x). Puede cubrir obligaciones, pero sin margen de maniobra. Cualquier retraso en cobros puede generar incumplimiento.`;
        return `Liquidez insuficiente (${v.toFixed(2)}x). Los activos corrientes no cubren las obligaciones a corto plazo. Riesgo inminente de cese de pagos.`;
      },
      rango: { bueno: "≥ 1.5", aceptable: "1.0 – 1.49", critico: "< 1.0" },
      descripcion: "Mide cuántos dólares en activos corrientes tiene la entidad por cada dólar de deuda a corto plazo.",
      barNormalizer: (v) => Math.min((v / 4) * 100, 100),
    },
    {
      nombre: "Prueba Ácida",
      valor: analisis.ratios.prueba_acida,
      unidad: "veces",
      icon: TrendingUp,
      semaforo: (v) => v >= 1.0 ? "verde" : v >= 0.7 ? "amarillo" : "rojo",
      interpretacion: (v) => {
        if (v >= 1.0) return `Sin dependencia de inventarios (${v.toFixed(2)}x). La entidad puede cubrir todos sus pasivos corrientes solo con efectivo y cuentas por cobrar.`;
        if (v >= 0.7) return `Dependencia parcial de inventarios (${v.toFixed(2)}x). La entidad podría tener dificultades si los inventarios no se liquidan a tiempo.`;
        return `Alta dependencia de inventarios (${v.toFixed(2)}x). Sin vender existencias, la entidad no puede afrontar sus obligaciones inmediatas.`;
      },
      rango: { bueno: "≥ 1.0", aceptable: "0.7 – 0.99", critico: "< 0.7" },
      descripcion: "Igual que la Liquidez Corriente pero excluye inventarios (el activo menos líquido).",
      barNormalizer: (v) => Math.min((v / 2) * 100, 100),
    },
    {
      nombre: "Margen Neto",
      valor: analisis.ratios.margen_neto,
      unidad: "%",
      icon: Percent,
      semaforo: (v) => v >= 0.1 ? "verde" : v >= 0.03 ? "amarillo" : "rojo",
      interpretacion: (v) => {
        const pct = (v * 100).toFixed(1);
        if (v >= 0.30) return `Margen muy alto (${pct}%). Atípico para cooperativas de servicios. Verificar que los ingresos estén correctamente registrados.`;
        if (v >= 0.15) return `Excelente margen (${pct}%). La cooperativa genera una utilidad sustancial sobre sus ingresos. Eficiencia operativa destacada.`;
        if (v >= 0.1)  return `Buen margen (${pct}%). La entidad es rentable y mantiene una buena relación ingresos–gastos.`;
        if (v >= 0.03) return `Margen ajustado (${pct}%). Rentabilidad moderada. Revisar la estructura de costos.`;
        if (v >= 0)    return `Margen mínimo (${pct}%). La entidad apenas cubre gastos. Alta vulnerabilidad a cambios del entorno.`;
        return `Margen negativo (${pct}%). La entidad opera con pérdidas. El patrimonio se está consumiendo para cubrir la diferencia.`;
      },
      rango: { bueno: "≥ 10%", aceptable: "3% – 9%", critico: "< 3%" },
      descripcion: "Porcentaje de los ingresos totales que se convierte en ganancia neta después de todos los gastos.",
      barNormalizer: (v) => Math.min(Math.max(v * 100 * 5, 0), 100),
    },
    {
      nombre: "Nivel de Endeudamiento",
      valor: analisis.ratios.nivel_endeudamiento,
      unidad: "%",
      icon: BarChart2,
      semaforo: (v) => v <= 0.4 ? "verde" : v <= 0.6 ? "amarillo" : "rojo",
      interpretacion: (v) => {
        const pct = (v * 100).toFixed(1);
        if (v <= 0.4) return `Endeudamiento bajo (${pct}%). Solo ${pct}% de los activos son financiados por terceros. La cooperativa es autosuficiente y tiene capacidad de apalancamiento.`;
        if (v <= 0.6) return `Endeudamiento moderado (${pct}%). Casi la mitad de los activos dependen de acreedores. Vigilar la tendencia para evitar deterioro de solvencia.`;
        return `Endeudamiento crítico (${pct}%). Más del 60% de los activos pertenecen a acreedores externos. La capacidad de obtener nuevos créditos es prácticamente nula.`;
      },
      rango: { bueno: "≤ 40%", aceptable: "41% – 60%", critico: "> 60%" },
      descripcion: "Porcentaje de los activos totales que están financiados con deuda externa.",
      barNormalizer: (v) => Math.min(v * 100, 100),
    },
    
    {
      nombre: "ROE",
      valor: (analisis.ratios as any).roe ?? null,
      unidad: "%",
      icon: Activity,
      semaforo: (v) => v >= 0.05 ? "verde" : v >= 0 ? "amarillo" : "rojo",
      interpretacion: (v) => {
        const pct = (v * 100).toFixed(2);
        if (v >= 0.15) return `Excelente retorno para los socios (${pct}%). Por cada $100 de patrimonio se generan $${pct} de utilidad neta.`;
        if (v >= 0.05) return `Retorno positivo (${pct}%). El patrimonio produce rendimiento, aunque moderado para el riesgo asumido.`;
        if (v >= 0)    return `Retorno muy bajo (${pct}%). El capital de los socios casi no produce rendimiento.`;
        return `Retorno negativo (${pct}%). El capital de los socios está siendo destruido período a período.`;
      },
      rango: { bueno: "≥ 5%", aceptable: "0% – 4.9%", critico: "< 0%" },
      descripcion: "Rentabilidad sobre el patrimonio: cuánta utilidad neta genera cada dólar aportado por los socios.",
      barNormalizer: (v) => Math.min(Math.max(v * 100 * 4, 0), 100),
    },
    {
      nombre: "Rotación de Activos",
      valor: (analisis.ratios as any).rotacion_activos ?? null,
      unidad: "veces",
      icon: Zap,
      semaforo: (v) => v >= 0.2 ? "verde" : v >= 0.05 ? "amarillo" : "rojo",
      interpretacion: (v) => {
        if (v >= 0.5)  return `Alta eficiencia de activos (${v.toFixed(4)}x). Los activos generan ingresos de forma muy productiva.`;
        if (v >= 0.2)  return `Buena rotación (${v.toFixed(4)}x). Los activos están siendo utilizados de manera eficiente para generar ingresos.`;
        if (v >= 0.05) return `Rotación moderada (${v.toFixed(4)}x). Típica en cooperativas con alta inversión en propiedad planta y equipo (activos no corrientes).`;
        return `Rotación muy baja (${v.toFixed(4)}x). Los activos generan muy pocos ingresos en relación a su valor. Posible sobredimensionamiento o activos subutilizados.`;
      },
      rango: { bueno: "≥ 0.20", aceptable: "0.05 – 0.19", critico: "< 0.05" },
      descripcion: "Cuántos dólares de ingresos genera la entidad por cada dólar invertido en activos totales.",
      barNormalizer: (v) => Math.min((v / 0.5) * 100, 100),
    },
  ];

  // Separar disponibles / no disponibles
  const disponibles    = indicadores.filter((i) => i.valor !== null && i.valor !== undefined);
  const noDisponibles  = indicadores.filter((i) => i.valor === null || i.valor === undefined);

  return (
    <div className="space-y-6 p-6 animate-in slide-in-from-bottom-4 duration-500">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => navigate(-1)} className="-ml-2">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver
            </Button>
            <h1 className="text-xl sm:text-2xl font-bold">Indicadores Financieros</h1>
          </div>
          <p className="text-muted-foreground text-sm pl-8 sm:pl-0 mt-1 sm:mt-0">
            Análisis detallado con interpretación por indicador
          </p>
        </div>
        <Button variant="outline" className="w-full md:w-auto ml-8 md:ml-0" onClick={() => navigate(`/analisis/resultado/${cargaId}`)}>
          <BarChart3 className="w-4 h-4 mr-2" />
          Ver Reporte Completo
        </Button>
      </div>

      {/* ── Empresa + riesgo ──────────────────────────────────────────────── */}
      <Card className="border-l-4 border-l-primary">
        <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm text-muted-foreground">Empresa analizada</p>
            <p className="text-lg font-semibold">{analisis.nombre_empresa || "Sin nombre"}</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-sm text-muted-foreground">Resultado ML</p>
            <Badge
              variant={analisis.probabilidad_fraude >= 0.7 ? "destructive" : analisis.probabilidad_fraude >= 0.3 ? "secondary" : "default"}
              className="text-sm"
            >
              {(analisis.probabilidad_fraude * 100).toFixed(1)}% riesgo
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* ── Resumen de semáforos ──────────────────────────────────────────── */}
      <ResumenCard indicadores={disponibles} />

      {/* ── Grid de indicadores ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {disponibles.map((ind) => {
          const nivel    = ind.semaforo(ind.valor!);
          const clases   = getSemaforoClasses(nivel);
          const SIcon    = getSemaforoIcon(nivel);
          const barVal   = ind.barNormalizer(ind.valor!);
          const displayV = ind.unidad === "%" ? `${(ind.valor! * 100).toFixed(2)}%` : `${ind.valor!.toFixed(4)} ${ind.unidad}`;

          return (
            <Card key={ind.nombre} className="transition-shadow hover:shadow-md">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${clases.bg} flex-shrink-0`}>
                      <ind.icon className={`w-4 h-4 ${clases.icon}`} />
                    </div>
                    <CardTitle className="text-base leading-tight">{ind.nombre}</CardTitle>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 mt-1 sm:mt-0">
                    <div className={`hidden sm:block w-2 h-2 rounded-full ${clases.dot}`} />
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${clases.badge}`}>
                      {getSemaforoLabel(nivel)}
                    </span>
                  </div>
                </div>
                <CardDescription className="text-xs mt-3 leading-relaxed">{ind.descripcion}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Valor + ícono */}
                <div className="flex items-end gap-2">
                  <span className={`text-3xl font-bold ${clases.text}`}>{displayV}</span>
                  <SIcon className={`w-6 h-6 mb-1 ${clases.icon}`} />
                </div>

                {/* Barra de progreso */}
                <Progress value={barVal} className={`h-2 ${clases.bar}`} />

                {/* Interpretación */}
                <div className="p-3 bg-muted/40 rounded-lg">
                  <div className="flex items-start gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-foreground/80 leading-relaxed">
                      {ind.interpretacion(ind.valor!)}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Rangos de referencia */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Rangos de referencia</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 border border-green-200">
                      Bueno: {ind.rango.bueno}
                    </span>
                    <span className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-800 border border-yellow-200">
                      Aceptable: {ind.rango.aceptable}
                    </span>
                    <span className="text-xs px-2 py-1 rounded bg-red-100 text-red-800 border border-red-200">
                      Crítico: {ind.rango.critico}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* ── Indicadores no disponibles ────────────────────────────────────── */}
      {noDisponibles.length > 0 && (
        <div>
          <p className="text-sm text-muted-foreground mb-3">Indicadores sin datos suficientes en este archivo:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {noDisponibles.map((ind) => (
              <Card key={ind.nombre} className="opacity-50 border-dashed">
                <CardContent className="flex items-center gap-3 py-4">
                  <ind.icon className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{ind.nombre}</p>
                    <p className="text-xs text-muted-foreground">Dato no disponible</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ── Resumen global ───────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Resumen Global de Salud Financiera
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {disponibles.map((ind) => {
              const nivel  = ind.semaforo(ind.valor!);
               const clases = getSemaforoClasses(nivel);
               return (
                 <div key={ind.nombre} className={`text-center p-2.5 sm:p-3 rounded-lg border flex flex-col justify-between items-center bg-white ${clases.bg} ${clases.badge.split(" ").find(c => c.startsWith("border-"))} shadow-sm`}>
                   <div>
                     <div className={`text-base sm:text-lg font-extrabold ${clases.text}`}>
                       {ind.unidad === "%" ? `${(ind.valor! * 100).toFixed(1)}%` : ind.valor!.toFixed(2)}
                     </div>
                     <div className="text-[10px] sm:text-xs text-slate-500 mt-1 leading-tight font-medium break-words max-w-full">{ind.nombre}</div>
                   </div>
                   <div className={`mt-2 inline-flex items-center justify-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${clases.badge} max-w-full shadow-sm`}>
                     <div className={`w-1.5 h-1.5 rounded-full ${clases.dot} flex-shrink-0`} />
                     <span className="truncate">{getSemaforoLabel(nivel)}</span>
                   </div>
                 </div>
               );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}