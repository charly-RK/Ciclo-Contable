import {
  Brain,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Info,
  BarChart3,
  PieChart,
  Target,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const featureImportance = [
  { name: "Variación de Ingresos", importance: 0.28, direction: "negative" },
  { name: "Ratio de Liquidez", importance: 0.22, direction: "positive" },
  { name: "Flujo de Caja Operativo", importance: 0.18, direction: "negative" },
  { name: "Margen de Utilidad", importance: 0.12, direction: "positive" },
  { name: "Rotación de Inventario", importance: 0.08, direction: "neutral" },
  { name: "Días de Cobro", importance: 0.07, direction: "negative" },
  { name: "Endeudamiento", importance: 0.05, direction: "negative" },
];

const modelMetrics = [
  { label: "Precisión", value: 94.2, description: "Predicciones correctas sobre el total" },
  { label: "Recall", value: 91.8, description: "Fraudes detectados sobre el total de fraudes" },
  { label: "F1-Score", value: 92.9, description: "Balance entre precisión y recall" },
  { label: "AUC-ROC", value: 96.5, description: "Área bajo la curva ROC" },
];

const riskFactors = [
  {
    category: "Financieros",
    factors: [
      { name: "Ingresos inconsistentes", impact: "Alto", detected: true },
      { name: "Margen operativo bajo", impact: "Medio", detected: true },
      { name: "Deuda excesiva", impact: "Alto", detected: false },
    ],
  },
  {
    category: "Operacionales",
    factors: [
      { name: "Rotación de inventario anormal", impact: "Medio", detected: true },
      { name: "Gastos administrativos elevados", impact: "Bajo", detected: false },
      { name: "Ciclo de conversión largo", impact: "Medio", detected: true },
    ],
  },
  {
    category: "Externos",
    factors: [
      { name: "Sector de alto riesgo", impact: "Medio", detected: false },
      { name: "Historial de alertas previas", impact: "Alto", detected: true },
      { name: "Cambios frecuentes de auditor", impact: "Alto", detected: false },
    ],
  },
];

export default function MLExplain() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Explicabilidad del Modelo</h1>
        <p className="text-muted-foreground mt-1">
          Comprende cómo el modelo ML toma decisiones de detección de fraude
        </p>
      </div>

      {/* Resumen del Modelo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              Métricas del Modelo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {modelMetrics.map((metric) => (
                <Tooltip key={metric.label}>
                  <TooltipTrigger asChild>
                    <div className="text-center p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-help">
                      <p className="text-3xl font-bold text-primary mb-1">
                        {metric.value}%
                      </p>
                      <p className="text-sm text-muted-foreground">{metric.label}</p>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{metric.description}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Umbral de Detección
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <p className="text-5xl font-bold text-primary mb-2">70%</p>
              <p className="text-sm text-muted-foreground">Umbral de Alerta</p>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Bajo</span>
                <span className="text-muted-foreground">Alto</span>
              </div>
              <div className="h-3 rounded-full bg-gradient-to-r from-success via-warning to-destructive relative">
                <div
                  className="absolute top-0 w-1 h-full bg-foreground rounded"
                  style={{ left: "70%" }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Importancia de Variables */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Importancia de Variables
            <Tooltip>
              <TooltipTrigger>
                <Info className="w-4 h-4 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p>
                  Muestra qué variables tienen mayor influencia en la predicción del
                  modelo. Las flechas indican si un valor alto de la variable aumenta
                  o disminuye el riesgo de fraude.
                </p>
              </TooltipContent>
            </Tooltip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {featureImportance.map((feature) => (
              <div key={feature.name} className="flex items-center gap-4">
                <div className="w-48 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    {feature.direction === "negative" ? (
                      <TrendingUp className="w-4 h-4 text-destructive" />
                    ) : feature.direction === "positive" ? (
                      <TrendingDown className="w-4 h-4 text-success" />
                    ) : (
                      <div className="w-4 h-4" />
                    )}
                    <span className="text-sm font-medium text-foreground">
                      {feature.name}
                    </span>
                  </div>
                </div>
                <div className="flex-1">
                  <Progress
                    value={feature.importance * 100}
                    className="h-4 [&>div]:bg-primary"
                  />
                </div>
                <div className="w-16 text-right">
                  <span className="text-sm font-semibold text-foreground">
                    {(feature.importance * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 rounded-lg bg-muted/50">
            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-destructive" />
                <span className="text-muted-foreground">Aumenta riesgo</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-success" />
                <span className="text-muted-foreground">Reduce riesgo</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Factores de Riesgo Evaluados */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-primary" />
            Factores de Riesgo Evaluados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {riskFactors.map((category) => (
              <div key={category.category}>
                <h4 className="font-semibold text-foreground mb-4">
                  {category.category}
                </h4>
                <div className="space-y-3">
                  {category.factors.map((factor) => (
                    <div
                      key={factor.name}
                      className={`p-3 rounded-lg border ${
                        factor.detected
                          ? "border-destructive/50 bg-destructive/5"
                          : "border-border bg-muted/30"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-sm font-medium ${
                            factor.detected ? "text-destructive" : "text-foreground"
                          }`}
                        >
                          {factor.name}
                        </span>
                        {factor.detected && (
                          <Badge variant="destructive" className="text-xs">
                            Detectado
                          </Badge>
                        )}
                      </div>
                      <Badge
                        variant={
                          factor.impact === "Alto"
                            ? "destructive"
                            : factor.impact === "Medio"
                            ? "secondary"
                            : "outline"
                        }
                        className="text-xs"
                      >
                        Impacto {factor.impact}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Información del Modelo */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-lg bg-primary/10">
              <Info className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-2">
                Acerca del Modelo
              </h4>
              <p className="text-muted-foreground">
                Este modelo utiliza un algoritmo de <strong>Random Forest</strong>{" "}
                entrenado con más de 50,000 estados financieros históricos. El modelo
                analiza patrones en ratios financieros, tendencias temporales y
                comparaciones sectoriales para identificar anomalías que podrían indicar
                fraude financiero. La explicabilidad se logra mediante técnicas de
                SHAP (SHapley Additive exPlanations).
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
