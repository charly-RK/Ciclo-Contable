import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    ShieldCheck,
    ShieldAlert,
    Shield,
    Activity,
    TrendingUp,
    DollarSign,
    Percent,
    CheckCircle2,
    AlertTriangle,
    Loader2,
    Scan,
    BrainCircuit,
    Lock,
    Download,
    CheckCircle,
    XCircle,
    ArrowRight,
    ChevronDown,
    ChevronUp,
    AlertCircle,
    Info,
    BarChart2,
    Zap,
} from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import analisisService, { AnalisisResponse } from "@/services/analisis.service";

// ─── Parsea el texto plano del backend en secciones estructuradas ────────────
function parsearExplicacion(texto: string) {
    if (!texto) return [];

    const lineas = texto.split("\n").map((l) => l.trim()).filter(Boolean);
    const secciones: { titulo: string; items: { tipo: "interpretacion" | "significado" | "alerta" | "info"; texto: string }[] }[] = [];
    let seccionActual: (typeof secciones)[0] | null = null;

    for (const linea of lineas) {
        // Encabezado de sección (ej: "1. LIQUIDEZ CORRIENTE: 19.0660" o "5. ROE (Rentabilidad...):")
        if (/^\d+\.\s+[^:]+[:)]/.test(linea) || linea.startsWith("---")) {
            if (seccionActual) secciones.push(seccionActual);
            const tituloFinal = linea.replace(/^\d+\.\s+/, "").replace(/[:)]$/, "").replace(/---/g, "").trim();
            seccionActual = { titulo: tituloFinal, items: [] };
            continue;
        }

        // Primera línea (resumen global)
        if (!seccionActual) {
            seccionActual = { titulo: "Resumen", items: [] };
        }

        const textoLimpio = linea.replace(/^[•\-]\s*/, "").trim();
        const lower = linea.toLowerCase();
        
        // FILTRO CRÍTICO: No mostrar nada relacionado con ROE o ROTACIÓN en el front
        if (lower.includes("roe") || lower.includes("rotación") || lower.includes("rotacion")) {
            continue;
        }

        // Evitar falsos positivos de "alerta" en frases negativas (ej: "No se detectan alertas")
        const esAlertaNegativa = lower.includes("no se detectan") || lower.includes("no existen") || lower.includes("sin señales") || lower.includes("no presenta");
        const esAlertaReal = (linea.includes("⚠️") || lower.includes("alerta")) && !esAlertaNegativa;

        if (linea.startsWith("Interpretación:") || linea.startsWith("   Interpretación:")) {
            seccionActual.items.push({ tipo: "interpretacion", texto: textoLimpio.replace(/^Interpretación:\s*/i, "") });
        } else if (linea.startsWith("Significado:") || linea.startsWith("   Significado:")) {
            seccionActual.items.push({ tipo: "significado", texto: textoLimpio.replace(/^Significado:\s*/i, "") });
        } else if (esAlertaReal || linea.startsWith("•")) {
            seccionActual.items.push({ tipo: "alerta", texto: textoLimpio });
        } else {
            seccionActual.items.push({ tipo: "info", texto: textoLimpio });
        }
    }

    if (seccionActual) secciones.push(seccionActual);
    
    // Filtrar secciones ocultas (ROTACI, ROE)
    return secciones.filter(s => !s.titulo.toUpperCase().includes("ROTACI") && !s.titulo.toUpperCase().includes("ROE"));
}

// ─── Ícono y color por tipo de ítem ─────────────────────────────────────────
const TIPO_ESTILO = {
    interpretacion: { icon: Info,         bg: "bg-blue-50 border-blue-200",   text: "text-blue-800",  label: "Interpretación" },
    significado:    { icon: CheckCircle2,  bg: "bg-slate-50 border-slate-200", text: "text-slate-700", label: "Significado" },
    alerta:         { icon: AlertTriangle, bg: "bg-red-50 border-red-200",     text: "text-red-800",   label: "Alerta" },
    info:           { icon: Info,          bg: "bg-gray-50 border-gray-200",   text: "text-gray-700",  label: "" },
};

// ─── Título legible para cada sección ───────────────────────────────────────
function limpiarTituloSeccion(titulo: string): string {
    return titulo
        .replace(/^\d+\.\s+/, "")
        .replace(/:\s*[\d.,\-]+.*$/, "")
        .replace("---", "")
        .trim();
}

// ─── Colores por tipo de sección/indicador ──────────────────────────────────
const COLOR_MAP: Record<string, { text: string; bg: string; border: string; icon: string; accent: string }> = {
    "LIQUIDEZ": { text: "text-blue-600",    bg: "bg-blue-50/30",    border: "border-blue-100",    icon: "bg-blue-100/50",    accent: "border-l-blue-500" },
    "ÁCIDA":    { text: "text-indigo-600",  bg: "bg-indigo-50/30",  border: "border-indigo-100",  icon: "bg-indigo-100/50",  accent: "border-l-indigo-500" },
    "ACIDA":    { text: "text-indigo-600",  bg: "bg-indigo-50/30",  border: "border-indigo-100",  icon: "bg-indigo-100/50",  accent: "border-l-indigo-500" },
    "ENDEU":    { text: "text-amber-600",   bg: "bg-amber-50/30",   border: "border-amber-100",   icon: "bg-amber-100/50",   accent: "border-l-amber-500" },
    "MARGEN":   { text: "text-emerald-600", bg: "bg-emerald-50/30", border: "border-emerald-100", icon: "bg-emerald-100/50", accent: "border-l-emerald-500" },
    "ROE":      { text: "text-purple-600",  bg: "bg-purple-50/30",  border: "border-purple-100",  icon: "bg-purple-100/50",  accent: "border-l-purple-500" },
    "ROTACI":   { text: "text-cyan-600",    bg: "bg-cyan-50/30",    border: "border-cyan-100",    icon: "bg-cyan-100/50",    accent: "border-l-cyan-500" },
    "RESUMEN":  { text: "text-slate-600",   bg: "bg-slate-50/30",   border: "border-slate-100",   icon: "bg-slate-100/50",   accent: "border-l-slate-500" },
    "CONCLUS":  { text: "text-primary",     bg: "bg-primary/5",     border: "border-primary/10",  icon: "bg-primary/10",     accent: "border-l-primary" },
};

function getColorPorSeccion(titulo: string) {
    const t = titulo.toUpperCase();
    for (const key in COLOR_MAP) {
        if (t.includes(key)) return COLOR_MAP[key];
    }
    return { text: "text-slate-600", bg: "bg-slate-50/30", border: "border-slate-100", icon: "bg-slate-100/50", accent: "border-l-slate-500" };
}

// ─── Ícono por nombre de sección ────────────────────────────────────────────
function iconoPorSeccion(titulo: string) {
    const t = titulo.toUpperCase();
    if (t.includes("LIQUIDEZ")) return DollarSign;
    if (t.includes("ÁCIDA") || t.includes("ACIDA")) return Activity;
    if (t.includes("ENDEU")) return BarChart2;
    if (t.includes("MARGEN")) return Percent;
    if (t.includes("ROE")) return TrendingUp;
    if (t.includes("ROTACI")) return Zap;
    if (t.includes("CONCLUS")) return CheckCircle2;
    return Info;
}

// ─── Tarjeta colapsable por indicador ───────────────────────────────────────
function SeccionIndicador({ seccion, defaultOpen = false }: { seccion: ReturnType<typeof parsearExplicacion>[0]; defaultOpen?: boolean }) {
    const [open, setOpen] = useState(defaultOpen);
    const titulo = limpiarTituloSeccion(seccion.titulo);
    const Icon = iconoPorSeccion(seccion.titulo);
    const colores = getColorPorSeccion(seccion.titulo);
    const tieneAlerta = seccion.items.some((i) => i.tipo === "alerta");

    return (
        <div className={`rounded-xl border-l-4 transition-all duration-200 ${tieneAlerta ? "border-red-500 bg-red-50/30" : `${colores.accent} bg-white shadow-sm border`}`}>
            <button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 rounded-xl transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${tieneAlerta ? "bg-red-100" : colores.icon}`}>
                        <Icon className={`w-4 h-4 ${tieneAlerta ? "text-red-600" : colores.text}`} />
                    </div>
                    <div>
                        <p className={`font-semibold text-sm ${tieneAlerta ? "text-red-900" : "text-slate-800"}`}>{titulo}</p>
                        {!open && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                {seccion.items[0]?.texto}
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {tieneAlerta && (
                        <Badge variant="destructive" className="text-xs py-0">Alerta</Badge>
                    )}
                    {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </div>
            </button>

            {open && (
                <div className="px-5 pb-4 space-y-3 animate-in slide-in-from-top-2 duration-200">
                    <div className="h-px bg-slate-100" />
                    {seccion.items.map((item, i) => {
                        const estilo = TIPO_ESTILO[item.tipo];
                        const ItemIcon = estilo.icon;
                        return (
                            <div key={i} className={`flex gap-3 p-3 rounded-lg border ${estilo.bg}`}>
                                <ItemIcon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${estilo.text}`} />
                                <div>
                                    {estilo.label && (
                                        <p className={`text-xs font-semibold uppercase tracking-wide mb-1 ${estilo.text}`}>{estilo.label}</p>
                                    )}
                                    <p className={`text-sm leading-relaxed ${estilo.text}`}>{item.texto}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// ════════════════════════════════════════════════════════════════════════════
export default function DetalleAnalisis() {
    const { cargaId } = useParams();
    const [searchParams] = useSearchParams();
    const isNewAnalysis = searchParams.get("new") === "true";
    const navigate = useNavigate();
    const { toast } = useToast();

    const [loading, setLoading] = useState(true);
    const [analisis, setAnalisis] = useState<AnalisisResponse | null>(null);
    const [animationStep, setAnimationStep] = useState(0);
    const [scanProgress, setScanProgress] = useState(0);
    const analisisEjecutado = useRef(false);

    useEffect(() => {
        if (isNewAnalysis && !analisisEjecutado.current) {
            analisisEjecutado.current = true;
            runAnalysisAnimation();
        } else if (!isNewAnalysis) {
            cargarAnalisis();
        }
    }, [cargaId]);

    const runAnalysisAnimation = async () => {
        setAnimationStep(1);
        const interval = setInterval(() => {
            setScanProgress((prev) => {
                if (prev >= 100) { clearInterval(interval); return 100; }
                return prev + 2;
            });
        }, 30);

        try {
            const result = await analisisService.ejecutarAnalisis(Number(cargaId));
            setTimeout(() => {
                setAnimationStep(2);
                setTimeout(() => {
                    setAnimationStep(3);
                    setTimeout(() => {
                        setAnalisis(result);
                        setLoading(false);
                        setAnimationStep(4);
                        
                        if (result.probabilidad_fraude >= 0.7) {
                            // Mostrar alerta llamativa en rojo
                            toast({ 
                                title: "⚠️ ALERTA DE FRAUDE CRÍTICA", 
                                description: `Alto riesgo detectado (Probabilidad: ${(result.probabilidad_fraude * 100).toFixed(1)}%). Revisa el análisis inmediatamente.`, 
                                variant: "destructive",
                                duration: 8000
                            });
                        }
                        
                        navigate(`/analisis/resultado/${cargaId}`, { replace: true });
                    }, 1000);
                }, 1500);
            }, 2000);
        } catch (error: any) {
            toast({ title: "Error", description: error.response?.data?.error || "Error al ejecutar analisis", variant: "destructive" });
            setLoading(false);
        }
    };

    const cargarAnalisis = async () => {
        try {
            setLoading(true);
            const data = await analisisService.obtenerAnalisis(Number(cargaId));
            setAnalisis(data);
        } catch (error: any) {
            toast({ title: "Error", description: error.response?.data?.error || "Error al cargar análisis", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const generatePDF = async () => {
        if (!analisis) return;
        toast({ title: "Generando PDF", description: "Preparando documento profesional..." });
        try {
            const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
            const margin = 20;
            let y = margin;
            const pageWidth = pdf.internal.pageSize.width;

            // Header
            pdf.setFillColor(30, 41, 59);
            pdf.rect(0, 0, pageWidth, 40, "F");
            pdf.setTextColor(255, 255, 255);
            pdf.setFontSize(22);
            pdf.setFont("times", "bold");
            pdf.text("Reporte de Análisis Financiero y Fraude", pageWidth / 2, 20, { align: "center" });
            pdf.setFontSize(11);
            pdf.setFont("times", "normal");
            pdf.text("Generado por Sistema de Detección de Fraude ML", pageWidth / 2, 30, { align: "center" });

            y = 50;
            pdf.setTextColor(0, 0, 0);
            pdf.setFontSize(14);
            pdf.setFont("times", "bold");
            pdf.text(`Empresa: ${analisis.nombre_empresa || "Empresa Desconocida"}`, margin, y);
            y += 8;
            
            pdf.setFontSize(12);
            pdf.setFont("times", "normal");
            pdf.text(`Documento Analizado: ${analisis.nombre_archivo || "Desconocido"}`, margin, y);
            y += 8;
            
            pdf.setFontSize(11);
            pdf.setFont("times", "normal");
            pdf.text(`Fecha de Análisis: ${new Date(analisis.analizado_en).toLocaleString()}`, margin, y);
            y += 6;
            pdf.text(`ID de Resultado: #${analisis.resultado_id}`, margin, y);
            y += 8;

            // Nivel de Riesgo y Gráfica
            pdf.setFont("times", "bold");
            const probText = `Nivel de Riesgo (Probabilidad): ${(analisis.probabilidad_fraude * 100).toFixed(1)}%`;
            let r=0, g=0, b=0;
            if (analisis.probabilidad_fraude >= 0.7) {
                r = 220; g = 38; b = 38; // Red
                pdf.setTextColor(r, g, b); 
            } else if (analisis.probabilidad_fraude >= 0.3) {
                r = 202; g = 138; b = 4; // Yellow
                pdf.setTextColor(r, g, b);
            } else {
                r = 22; g = 163; b = 74; // Green
                pdf.setTextColor(r, g, b);
            }
            pdf.text(probText, margin, y);
            pdf.setTextColor(0, 0, 0);
            
            // Dibujar gráfica de barra
            y += 4;
            const barWidth = 100;
            const barHeight = 6;
            pdf.setFillColor(226, 232, 240); // bg gris claro
            pdf.rect(margin, y, barWidth, barHeight, "F");
            pdf.setFillColor(r, g, b); // color según riesgo
            pdf.rect(margin, y, barWidth * analisis.probabilidad_fraude, barHeight, "F");
            // Bordes de la barra
            pdf.setDrawColor(148, 163, 184);
            pdf.setLineWidth(0.2);
            pdf.rect(margin, y, barWidth, barHeight, "S");
            y += 14;

            // 1. Indicadores Financieros
            pdf.setFontSize(14);
            pdf.setFont("times", "bold");
            pdf.text("1. Resumen de Indicadores Clave", margin, y);
            y += 8;

            pdf.setFontSize(11);
            indicadoresRow.forEach(ind => {
                pdf.setFont("times", "bold");
                const valStr = ind.valor !== null && ind.valor !== undefined ? 
                    (ind.unidad === "%" ? `${(ind.valor * 100).toFixed(2)}%` : ind.valor.toFixed(2)) : "N/A";
                pdf.text(`• ${ind.nombre}: `, margin + 5, y);
                const nameWidth = pdf.getTextWidth(`• ${ind.nombre}: `);
                
                pdf.setFont("times", "normal");
                const resText = ind.valor !== null && ind.valor !== undefined ? ind.resumen(ind.valor) : "";
                pdf.text(`${valStr} - ${resText}`, margin + 5 + nameWidth, y);
                y += 6;
            });
            y += 6;

            // 2. Análisis Profundo
            pdf.setFontSize(14);
            pdf.setFont("times", "bold");
            pdf.text("2. Análisis Profundo y Explicación (IA)", margin, y);
            y += 8;

            pdf.setFontSize(11);
            const secciones = parsearExplicacion(analisis.resultado_texto);
            
            secciones.forEach(sec => {
                const tituloLimpio = limpiarTituloSeccion(sec.titulo).toUpperCase();
                // Omitir ROE y ROTACION
                if (tituloLimpio.includes("ROTACI") || tituloLimpio.includes("ROE")) return;

                if (y > 270) {
                    pdf.addPage();
                    y = margin;
                }

                pdf.setFont("times", "bold");
                pdf.text(tituloLimpio, margin, y);
                y += 6;

                pdf.setFont("times", "normal");
                sec.items.forEach(item => {
                    let prefix = "• ";
                    if (item.tipo === "interpretacion") prefix = "Interpretación: ";
                    if (item.tipo === "significado") prefix = "Significado: ";
                    if (item.tipo === "alerta") prefix = "ALERTA: ";

                    const textLines = pdf.splitTextToSize(`${prefix}${item.texto}`, pageWidth - margin * 2 - 5);
                    
                    if (y + (textLines.length * 5) > 280) {
                        pdf.addPage();
                        y = margin;
                    }
                    
                    if (item.tipo === "alerta") pdf.setTextColor(220, 38, 38);
                    else pdf.setTextColor(0, 0, 0);

                    pdf.text(textLines, margin + 5, y);
                    pdf.setTextColor(0, 0, 0);
                    y += textLines.length * 5 + 2;
                });
                y += 4;
            });

            // Footer
            const pageCount = (pdf as any).internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                pdf.setPage(i);
                pdf.setFillColor(241, 245, 249);
                pdf.rect(0, 287, pageWidth, 10, "F");
                pdf.setTextColor(100, 116, 139);
                pdf.setFontSize(8);
                pdf.setFont("times", "italic");
                pdf.text(`Documento confidencial — Página ${i} de ${pageCount}`, pageWidth / 2, 293, { align: "center" });
            }

            pdf.save(`Reporte_Auditoria_${analisis.nombre_empresa || "Empresa"}.pdf`);
            toast({ title: "Reporte Profesional Generado", description: "Descarga completada en formato PDF." });
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudo generar el documento PDF", variant: "destructive" });
        }
    };

    useEffect(() => {
        if (searchParams.get("download") === "true" && analisis && !loading) {
            setTimeout(generatePDF, 1000);
        }
    }, [searchParams, analisis, loading]);

    const getRiskColor  = (p: number) => p >= 0.7 ? "text-red-600"    : p >= 0.3 ? "text-yellow-600"  : "text-green-600";
    const getRiskBg     = (p: number) => p >= 0.7 ? "bg-red-50"       : p >= 0.3 ? "bg-yellow-50"     : "bg-green-50";
    const getRiskBorder = (p: number) => p >= 0.7 ? "border-red-200"  : p >= 0.3 ? "border-yellow-200": "border-green-200";
    const getRiskIcon   = (p: number) => p >= 0.7 ? ShieldAlert        : p >= 0.3 ? Shield              : ShieldCheck;

    // ─── Loading: animación ──────────────────────────────────────────────────
    if (loading && isNewAnalysis) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-8 animate-in fade-in duration-500">
                <div className="relative w-32 h-32">
                    {animationStep === 1 && (<><Scan className="w-32 h-32 text-primary animate-pulse" /><div className="absolute inset-0 flex items-center justify-center"><span className="text-xl font-bold">{scanProgress}%</span></div></>)}
                    {animationStep === 2 && <BrainCircuit className="w-32 h-32 text-purple-600 animate-bounce" />}
                    {animationStep === 3 && <Lock className="w-32 h-32 text-green-600 animate-ping" />}
                </div>
                <div className="text-center space-y-2">
                    <h2 className="text-2xl font-bold">
                        {animationStep === 1 && "Escaneando datos financieros..."}
                        {animationStep === 2 && "Analizando patrones con IA..."}
                        {animationStep === 3 && "Generando reporte de seguridad..."}
                    </h2>
                    <p className="text-muted-foreground">
                        {animationStep === 1 && "Verificando integridad y estructura"}
                        {animationStep === 2 && "Detectando anomalías y riesgos"}
                        {animationStep === 3 && "Calculando indicadores finales"}
                    </p>
                </div>
                <div className="w-64">
                    <Progress value={animationStep === 1 ? scanProgress : animationStep === 2 ? 66 : animationStep === 3 ? 90 : 100} className="h-2" />
                </div>
            </div>
        );
    }

    if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
    if (!analisis) return null;

    const RiskIcon   = getRiskIcon(analisis.probabilidad_fraude);
    const secciones  = parsearExplicacion(analisis.resultado_texto);
    const hayAlertas = secciones.some((s) => s.items.some((i) => i.tipo === "alerta"));

    // ─── indicadores card row ────────────────────────────────────────────────
    const indicadoresRow = [
        {
            nombre: "Liquidez Corriente", valor: analisis.ratios.liquidez_corriente, unidad: "veces", icon: DollarSign,
            semaforo: (v: number) => v >= 1.5 ? "verde" : v >= 1.0 ? "amarillo" : "rojo",
            descripcion: "Capacidad de pago a corto plazo",
            resumen: (v: number) => v >= 1.5 ? "Liquidez saludable" : v >= 1.0 ? "Liquidez ajustada" : "Liquidez insuficiente",
        },
        {
            nombre: "Prueba Ácida", valor: analisis.ratios.prueba_acida, unidad: "veces", icon: TrendingUp,
            semaforo: (v: number) => v >= 1.0 ? "verde" : v >= 0.7 ? "amarillo" : "rojo",
            descripcion: "Liquidez sin inventarios",
            resumen: (v: number) => v >= 1.0 ? "Sin dependencia de inventarios" : v >= 0.7 ? "Dependencia moderada" : "Alta dependencia de inventarios",
        },
        {
            nombre: "Endeudamiento", valor: analisis.ratios.nivel_endeudamiento, unidad: "%", icon: Activity,
            semaforo: (v: number) => v <= 0.4 ? "verde" : v <= 0.6 ? "amarillo" : "rojo",
            descripcion: "Proporción de deuda",
            resumen: (v: number) => v <= 0.4 ? "Bajo endeudamiento" : v <= 0.6 ? "Endeudamiento moderado" : "Alto endeudamiento",
        },
        {
            nombre: "Margen Neto", valor: analisis.ratios.margen_neto, unidad: "%", icon: Percent,
            semaforo: (v: number) => v >= 0.1 ? "verde" : v >= 0.03 ? "amarillo" : "rojo",
            descripcion: "Rentabilidad final",
            resumen: (v: number) => v >= 0.1 ? "Margen rentable" : v >= 0.03 ? "Margen moderado" : "Margen crítico",
        },
        
    ] as const;

    return (
        <div className="space-y-6 p-6 animate-in slide-in-from-bottom-4 duration-700">

            {/* ── Header ──────────────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <Button variant="ghost" onClick={() => navigate(-1)} className="-ml-2">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Volver
                </Button>
                <div className="flex flex-col xs:flex-row items-start sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <Button variant="outline" onClick={generatePDF} className="w-full sm:w-auto text-xs sm:text-sm h-8 sm:h-10">
                        <Download className="w-4 h-4 mr-2" />
                        Descargar PDF
                    </Button>
                    <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">
                        Analizado el {new Date(analisis.analizado_en).toLocaleDateString()}
                    </span>
                </div>
            </div>

            <div id="report-content" className="space-y-6 p-4 bg-background">

                {/* ── Banner de riesgo ─────────────────────────────────────── */}
                <Card className={`border-2 ${getRiskBorder(analisis.probabilidad_fraude)}`}>
                    <CardContent className="p-4 sm:p-8">
                        <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8">
                            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 text-center sm:text-left">
                                <div className={`p-4 rounded-full ${getRiskBg(analisis.probabilidad_fraude)} shrink-0`}>
                                    <RiskIcon className={`w-12 h-12 sm:w-16 sm:h-16 ${getRiskColor(analisis.probabilidad_fraude)}`} />
                                </div>
                                <div>
                                    <h1 className="text-2xl sm:text-3xl font-bold mb-2">Reporte de Análisis de Fraude</h1>
                                    <div className="flex flex-col sm:flex-row items-center gap-2">
                                        <Badge
                                            variant={analisis.probabilidad_fraude >= 0.7 ? "destructive" : analisis.probabilidad_fraude >= 0.3 ? "secondary" : "default"}
                                            className="text-sm sm:text-lg px-3 py-1 sm:px-4"
                                        >
                                            {analisis.probabilidad_fraude >= 0.7 ? "ALTO RIESGO" : analisis.probabilidad_fraude >= 0.3 ? "RIESGO MEDIO" : "BAJO RIESGO"}
                                        </Badge>
                                        <span className="text-sm sm:text-base text-muted-foreground">
                                            Probabilidad: {(analisis.probabilidad_fraude * 100).toFixed(1)}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                            {/* Gauge */}
                            <div className="relative w-48 h-24 flex items-end justify-center overflow-hidden">
                                <div className="absolute w-48 h-48 rounded-full border-[12px] border-muted top-0" />
                                <div
                                    className={`absolute w-48 h-48 rounded-full border-[12px] border-current top-0 transition-all duration-1000 ease-out ${getRiskColor(analisis.probabilidad_fraude)}`}
                                    style={{ clipPath: "polygon(0 0, 100% 0, 100% 50%, 0 50%)", transform: `rotate(${analisis.probabilidad_fraude * 180 - 180}deg)` }}
                                />
                                <span className="text-2xl font-bold mb-2 z-10">
                                    {(analisis.probabilidad_fraude * 100).toFixed(0)}%
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* ── Análisis IA — Resumen y Conclusión ─────────────────── */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                            <BrainCircuit className="w-5 h-5 text-primary" />
                            Análisis de Inteligencia Artificial
                        </h3>
                        {hayAlertas && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                Señales de alerta detectadas
                            </Badge>
                        )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Expande cada indicador para ver la interpretación y significado detallado.
                    </p>

                    <div className="space-y-3 mt-4">
                        {secciones.find(s => limpiarTituloSeccion(s.titulo).toUpperCase() === "RESUMEN") && (
                            <SeccionIndicador 
                                seccion={secciones.find(s => limpiarTituloSeccion(s.titulo).toUpperCase() === "RESUMEN")!} 
                                defaultOpen={true} 
                            />
                        )}
                        {secciones.find(s => limpiarTituloSeccion(s.titulo).toUpperCase().includes("CONCLUS")) && (
                            <SeccionIndicador 
                                seccion={secciones.find(s => limpiarTituloSeccion(s.titulo).toUpperCase().includes("CONCLUS"))!} 
                                defaultOpen={true} 
                            />
                        )}
                    </div>
                </div>

                {/* ── Indicadores Financieros Clave (4 Contenedores) ────────── */}
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                            <Activity className="w-5 h-5" />
                            Indicadores Financieros Clave
                        </h3>
                        <Button variant="outline" size="sm" onClick={() => navigate(`/indicadores/${cargaId}`)}>
                            Ver Análisis Profundo
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                        {indicadoresRow.map((ind) => {
                            const valor = ind.valor;
                            if (valor === null || valor === undefined) {
                                return (
                                    <Card key={ind.nombre}>
                                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                            <CardTitle className="text-sm font-medium">{ind.nombre}</CardTitle>
                                            <ind.icon className="h-4 w-4 text-muted-foreground" />
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-2xl font-bold">N/A</div>
                                            <p className="text-xs text-muted-foreground mt-1">{ind.descripcion}</p>
                                        </CardContent>
                                    </Card>
                                );
                            }

                            const nivel = ind.semaforo(valor);
                            const colorVal   = nivel === "verde" ? "text-green-600"  : nivel === "amarillo" ? "text-yellow-600"  : "text-red-600";
                            const bgVal      = nivel === "verde" ? "bg-green-50"     : nivel === "amarillo" ? "bg-yellow-50"     : "bg-red-50";
                            const IconEstado = nivel === "verde" ? CheckCircle : nivel === "amarillo" ? AlertTriangle : XCircle;
                            const displayVal = ind.unidad === "%" ? `${(valor * 100).toFixed(2)}%` : `${valor.toFixed(2)}`;
                            
                            const coloresInd = getColorPorSeccion(ind.nombre);

                            return (
                                <Card key={ind.nombre} className={`hover:shadow-md transition-shadow border-l-4 ${coloresInd.accent} bg-white flex flex-col justify-between`}>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className={`text-xs sm:text-sm font-bold text-slate-700 leading-tight`}>{ind.nombre}</CardTitle>
                                        <div className={`p-1.5 rounded-md ${coloresInd.icon} flex-shrink-0`}>
                                            <ind.icon className={`h-4 w-4 ${coloresInd.text}`} />
                                        </div>
                                    </CardHeader>
                                    <CardContent className="flex-1 flex flex-col justify-between pt-1">
                                        <div>
                                            <div className={`text-2xl font-bold flex items-center gap-2 ${colorVal}`}>
                                                {displayVal}
                                                <IconEstado className="w-5 h-5" />
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1 font-medium">{ind.descripcion}</p>
                                        </div>
                                        <div className={`mt-3 px-2 py-1 rounded-md text-[10px] font-bold border ${colorVal} ${coloresInd.icon} ${coloresInd.border} shadow-sm text-center flex items-center justify-center leading-tight min-h-[28px]`}>
                                            {ind.resumen(valor)}
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </div>

                {/* ── Detalle de Indicadores (Resto de la IA) ────────────────── */}
                <div className="space-y-3">
                    {secciones
                        .filter(s => {
                            const t = limpiarTituloSeccion(s.titulo).toUpperCase();
                            // Ocultamos ROE y ROTACIÓN del front, pero se mantienen en el código
                            return t !== "RESUMEN" && !t.includes("CONCLUS") && !t.includes("ROTACI") && !t.includes("ROE");
                        })
                        .map((sec, i) => (
                            <SeccionIndicador
                                key={i}
                                seccion={sec}
                                defaultOpen={sec.items.some((it) => it.tipo === "alerta")}
                            />
                        ))
                    }
                </div>

            </div>
        </div>
    );
}