import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    FileSpreadsheet,
    TrendingUp,
    BarChart3,
    Percent,
    Loader2,
    Download,
    CheckCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import empresaService, { EmpresaDetalleResponse } from "@/services/empresa.service";
import finanzasService, {
    DatosDetalladosResponse,
    AnalisisVerticalResponse,
    AnalisisHorizontalResponse,
} from "@/services/finanzas.service";
import analisisService from "@/services/analisis.service";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function DetalleFinanciero() {
    const { empresaId, cargaId } = useParams();
    const navigate = useNavigate();
    const { toast } = useToast();

    const [empresa, setEmpresa] = useState<EmpresaDetalleResponse | null>(null);
    const [datosDetallados, setDatosDetallados] = useState<DatosDetalladosResponse | null>(null);
    const [analisisVertical, setAnalisisVertical] = useState<AnalisisVerticalResponse | null>(null);
    const [analisisHorizontal, setAnalisisHorizontal] = useState<AnalisisHorizontalResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("general");
    const [analisisCompletados, setAnalisisCompletados] = useState<number[]>([]);

    useEffect(() => {
        cargarDatos();
    }, [empresaId, cargaId]);

    const cargarDatos = async () => {
        try {
            setLoading(true);

            if (empresaId) {
                const empresaData = await empresaService.obtenerEmpresa(Number(empresaId));
                setEmpresa(empresaData);
            }

            if (cargaId) {
                const detallados = await finanzasService.obtenerDatosDetallados(Number(cargaId));
                setDatosDetallados(detallados);

                const vertical = await finanzasService.obtenerAnalisisVertical(Number(cargaId));
                setAnalisisVertical(vertical);
            }

            if (empresaId) {
                try {
                    const horizontal = await finanzasService.obtenerAnalisisHorizontal(Number(empresaId));
                    setAnalisisHorizontal(horizontal);
                } catch (error) {
                    console.log("No hay análisis horizontal disponible");
                }

                try {
                    const analisisData = await analisisService.listarAnalisisEmpresa(Number(empresaId));
                    const cargasAnalizadas = analisisData.analisis.map((a: any) => a.carga_id);
                    setAnalisisCompletados(cargasAnalizadas);
                } catch (error) {
                    console.log("Error cargando lista de análisis completados");
                }
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.error || "Error al cargar datos",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (value: number | null | undefined) => {
        if (value == null) return "$0.00";
        return new Intl.NumberFormat('es-EC', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
        }).format(value);
    };

    const getVariationColor = (value: number | null | undefined) => {
        if (value == null) return "text-gray-600";
        if (value > 0) return "text-green-600";
        if (value < 0) return "text-red-600";
        return "text-gray-600";
    };

    const generatePDF = () => {
        if (!datosDetallados) return;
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
            pdf.text("Reporte de Análisis Financiero", pageWidth / 2, 20, { align: "center" });
            pdf.setFontSize(11);
            pdf.setFont("times", "normal");
            pdf.text("Detalle de Estados Financieros y Análisis", pageWidth / 2, 30, { align: "center" });

            y = 50;
            pdf.setTextColor(0, 0, 0);
            pdf.setFontSize(14);
            pdf.setFont("times", "bold");
            pdf.text(`Empresa: ${empresa?.nombre || "Empresa Desconocida"}`, margin, y);
            y += 8;
            
            pdf.setFontSize(12);
            pdf.setFont("times", "normal");
            pdf.text(`Documento Analizado: ${datosDetallados?.nombre_archivo || "Desconocido"}`, margin, y);
            y += 8;

            pdf.setFontSize(11);
            pdf.text(`Fecha de Carga: ${datosDetallados?.fecha_carga ? new Date(datosDetallados.fecha_carga).toLocaleDateString('es-ES') : "Desconocida"}`, margin, y);
            y += 12;

            // Análisis Vertical - Estado de Situación
            if (analisisVertical) {
                pdf.setFontSize(14);
                pdf.setFont("times", "bold");
                pdf.text("Análisis Vertical - Estado de Situación", margin, y);
                y += 6;
                pdf.setFontSize(10);
                pdf.setFont("times", "normal");
                pdf.text(`Total Activos: ${formatCurrency(analisisVertical.estado_situacion.total_activos)}`, margin, y);
                y += 4;

                autoTable(pdf, {
                    startY: y,
                    head: [['Código', 'Cuenta', 'Valor', '% del Total']],
                    body: analisisVertical.estado_situacion.cuentas.map(c => [
                        c.codigo, 
                        c.cuenta, 
                        formatCurrency(c.valor), 
                        `${Number(c.porcentaje || 0).toFixed(2)}%`
                    ]),
                    theme: 'striped',
                    headStyles: { fillColor: [30, 41, 59] },
                    margin: { left: margin, right: margin }
                });
                
                y = (pdf as any).lastAutoTable.finalY + 15;
                if (y > 250) { pdf.addPage(); y = margin; }

                // Análisis Vertical - Resultados
                pdf.setFontSize(14);
                pdf.setFont("times", "bold");
                pdf.text("Análisis Vertical - Estado de Resultados", margin, y);
                y += 6;
                pdf.setFontSize(10);
                pdf.setFont("times", "normal");
                pdf.text(`Total Ingresos: ${formatCurrency(analisisVertical.estado_resultados.total_ingresos)}`, margin, y);
                y += 4;

                autoTable(pdf, {
                    startY: y,
                    head: [['Código', 'Cuenta', 'Valor', '% del Total']],
                    body: analisisVertical.estado_resultados.cuentas.map(c => [
                        c.codigo, 
                        c.cuenta, 
                        formatCurrency(c.valor), 
                        `${Number(c.porcentaje || 0).toFixed(2)}%`
                    ]),
                    theme: 'striped',
                    headStyles: { fillColor: [30, 41, 59] },
                    margin: { left: margin, right: margin }
                });
                
                y = (pdf as any).lastAutoTable.finalY + 15;
            }

            // Análisis Horizontal si existe
            if (analisisHorizontal) {
                if (y > 220) { pdf.addPage(); y = margin; }
                
                pdf.setFontSize(14);
                pdf.setFont("times", "bold");
                pdf.text("Análisis Horizontal - Estado de Situación", margin, y);
                y += 6;
                pdf.setFontSize(10);
                pdf.setFont("times", "normal");
                pdf.text(`Comparando: ${analisisHorizontal.periodo_actual.nombre_archivo} vs ${analisisHorizontal.periodo_anterior.nombre_archivo}`, margin, y);
                y += 4;

                autoTable(pdf, {
                    startY: y,
                    head: [['Cuenta', 'Período Actual', 'Período Anterior', 'Variación $', 'Variación %']],
                    body: analisisHorizontal.estado_situacion.map(c => [
                        c.cuenta, 
                        formatCurrency(c.periodo_actual), 
                        formatCurrency(c.periodo_anterior), 
                        formatCurrency(c.variacion_absoluta), 
                        `${Number(c.variacion_porcentual || 0).toFixed(2)}%`
                    ]),
                    theme: 'striped',
                    headStyles: { fillColor: [30, 41, 59] },
                    margin: { left: margin, right: margin }
                });

                y = (pdf as any).lastAutoTable.finalY + 15;
                if (y > 250) { pdf.addPage(); y = margin; }

                pdf.setFontSize(14);
                pdf.setFont("times", "bold");
                pdf.text("Análisis Horizontal - Estado de Resultados", margin, y);
                y += 6;

                autoTable(pdf, {
                    startY: y,
                    head: [['Cuenta', 'Período Actual', 'Período Anterior', 'Variación $', 'Variación %']],
                    body: analisisHorizontal.estado_resultados.map(c => [
                        c.cuenta, 
                        formatCurrency(c.periodo_actual), 
                        formatCurrency(c.periodo_anterior), 
                        formatCurrency(c.variacion_absoluta), 
                        `${Number(c.variacion_porcentual || 0).toFixed(2)}%`
                    ]),
                    theme: 'striped',
                    headStyles: { fillColor: [30, 41, 59] },
                    margin: { left: margin, right: margin }
                });
            }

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

            pdf.save(`Reporte_Financiero_${empresa?.nombre || "Empresa"}.pdf`);
            toast({ title: "Reporte Profesional Generado", description: "Descarga completada en formato PDF." });
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudo generar el documento PDF", variant: "destructive" });
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 w-full md:w-auto">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="-ml-2">
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Análisis Financiero</h1>
                    </div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 mt-1 sm:mt-0 w-full sm:w-auto pl-8 sm:pl-0">
                        <span className="text-sm sm:text-base text-muted-foreground font-medium shrink-0">{empresa?.nombre}</span>
                        <span className="hidden sm:inline text-muted-foreground">-</span>
                        {empresa?.cargas && (
                            <Select
                                value={cargaId}
                                onValueChange={(value) => navigate(`/empresas/${empresaId}/carga/${value}`)}
                            >
                                <SelectTrigger 
                                    className="w-full sm:w-auto min-w-0 sm:min-w-[300px] sm:max-w-none h-auto min-h-9 py-1.5 px-3 bg-background text-left font-normal [&>span]:line-clamp-none [&>span]:whitespace-normal sm:[&>span]:whitespace-nowrap [&>span]:break-words"
                                    title={(() => {
                                        const c = empresa.cargas.find(x => x.carga_id.toString() === cargaId);
                                        return c ? c.nombre_archivo : "Seleccionar archivo";
                                    })()}
                                >
                                    <SelectValue placeholder="Seleccionar archivo" />
                                </SelectTrigger>
                                <SelectContent className="w-[calc(100vw-2rem)] sm:w-auto sm:min-w-[360px] sm:max-w-[750px] max-h-[350px]">
                                    {empresa.cargas.map((carga) => {
                                        const isAnalyzed = analisisCompletados.includes(carga.carga_id);
                                        // Extraer año de 4 dígitos (con o sin guiones bajos, ej: 2023, 2025, 2026)
                                        const match = carga.nombre_archivo.match(/(?:^|[^0-9])((?:19|20)\d{2})(?:[^0-9]|$)/);
                                        const year = match ? match[1] : (carga.fecha_carga ? new Date(carga.fecha_carga).getFullYear() : 'S/A');
                                        const cleanName = carga.nombre_archivo.replace(/_/g, ' ');
                                        const displayName = `[${year}] ${cleanName}`;

                                        return (
                                            <SelectItem key={carga.carga_id} value={carga.carga_id.toString()} className="py-2 cursor-pointer">
                                                <div className="flex items-center gap-2.5 w-full">
                                                    {isAnalyzed ? (
                                                        <div className="w-2.5 h-2.5 rounded-full bg-green-500 shrink-0" title="Analizado" />
                                                    ) : (
                                                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500 shrink-0" title="Pendiente de análisis" />
                                                    )}
                                                    <span 
                                                        className="text-xs sm:text-sm font-medium whitespace-normal sm:whitespace-nowrap break-words sm:break-normal"
                                                        title={displayName}
                                                    >
                                                        {displayName}
                                                    </span>
                                                </div>
                                            </SelectItem>
                                        );
                                    })}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto mt-2 md:mt-0 pl-8 md:pl-0">
                    <Button 
                        onClick={() => {
                            if (analisisCompletados.includes(Number(cargaId))) {
                                navigate(`/analisis/resultado/${cargaId}`);
                            } else {
                                navigate(`/analisis/resultado/${cargaId}?new=true`);
                            }
                        }}
                        className={analisisCompletados.includes(Number(cargaId))
                            ? "bg-green-600 hover:bg-green-700 text-white"
                            : "bg-primary hover:bg-primary/90 text-primary-foreground"}
                        disabled={!cargaId}
                    >
                        {analisisCompletados.includes(Number(cargaId)) ? (
                            <>
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Ver Análisis
                            </>
                        ) : (
                            <>
                                <TrendingUp className="w-4 h-4 mr-2" />
                                Analizar
                            </>
                        )}
                    </Button>
                    <Button variant="outline" onClick={generatePDF}>
                        <Download className="w-4 h-4 mr-2" />
                        Exportar PDF
                    </Button>
                </div>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Empresa</CardTitle>
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold truncate" title={empresa?.nombre}>{empresa?.nombre}</div>
                        <p className="text-xs text-muted-foreground">{empresa?.ruc}</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Archivo</CardTitle>
                        <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl font-bold truncate" title={datosDetallados?.nombre_archivo}>
                            {datosDetallados?.nombre_archivo}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {datosDetallados?.fecha_carga && new Date(datosDetallados.fecha_carga).toLocaleDateString('es-ES')}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Estado de Situación</CardTitle>
                        <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{datosDetallados?.total_cuentas_situacion}</div>
                        <p className="text-xs text-muted-foreground">cuentas contables</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Estado de Resultados</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{datosDetallados?.total_cuentas_resultados}</div>
                        <p className="text-xs text-muted-foreground">cuentas contables</p>
                    </CardContent>
                </Card>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="flex flex-col sm:flex-row w-full h-auto gap-1 bg-transparent sm:bg-muted p-0 sm:p-1">
                    <TabsTrigger value="general" className="w-full sm:w-auto data-[state=active]:bg-background border sm:border-0">General</TabsTrigger>
                    <TabsTrigger value="situacion" className="w-full sm:w-auto data-[state=active]:bg-background border sm:border-0">Estado de Situación</TabsTrigger>
                    <TabsTrigger value="resultados" className="w-full sm:w-auto data-[state=active]:bg-background border sm:border-0">Estado de Resultados</TabsTrigger>
                    <TabsTrigger value="vertical" className="w-full sm:w-auto data-[state=active]:bg-background border sm:border-0">Análisis Vertical</TabsTrigger>
                    <TabsTrigger value="horizontal" disabled={!analisisHorizontal} className="w-full sm:w-auto data-[state=active]:bg-background border sm:border-0">
                        Análisis Horizontal
                    </TabsTrigger>
                </TabsList>

                {/* Tab: General */}
                <TabsContent value="general" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Información de la Empresa</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Razón Social</p>
                                    <p className="text-lg">{empresa?.razon_social || empresa?.nombre}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">RUC</p>
                                    <p className="text-lg font-mono">{empresa?.ruc}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Fecha de Carga</p>
                                    <p className="text-lg">
                                        {datosDetallados?.fecha_carga && new Date(datosDetallados.fecha_carga).toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: 'long',
                                            year: 'numeric'
                                        })}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Resumen del Archivo</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <p className="text-sm font-medium text-muted-foreground">Estado de Situación</p>
                                    <p className="text-3xl font-bold">{datosDetallados?.total_cuentas_situacion}</p>
                                    <p className="text-sm text-muted-foreground">cuentas contables registradas</p>
                                </div>
                                <div className="space-y-2">
                                    <p className="text-sm font-medium text-muted-foreground">Estado de Resultados</p>
                                    <p className="text-3xl font-bold">{datosDetallados?.total_cuentas_resultados}</p>
                                    <p className="text-sm text-muted-foreground">cuentas contables registradas</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab: Estado de Situación */}
                <TabsContent value="situacion">
                    <Card>
                        <CardHeader>
                            <CardTitle>Estado de Situación Financiera (Balance General)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="hidden sm:table-cell">Código</TableHead>
                                        <TableHead>Cuenta</TableHead>
                                        <TableHead>Categoría</TableHead>
                                        <TableHead className="text-right">Valor</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {datosDetallados?.estado_situacion.map((cuenta) => (
                                        <TableRow key={cuenta.id}>
                                            <TableCell className="hidden sm:table-cell font-mono text-sm">{cuenta.codigo}</TableCell>
                                            <TableCell className="font-medium">{cuenta.cuenta}</TableCell>
                                            <TableCell>
                                                {cuenta.categoria && (
                                                    <Badge variant="outline">{cuenta.categoria}</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right font-mono">
                                                {formatCurrency(cuenta.rubro_economico)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab: Estado de Resultados */}
                <TabsContent value="resultados">
                    <Card>
                        <CardHeader>
                            <CardTitle>Estado de Resultados (P&L)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="hidden sm:table-cell">Código</TableHead>
                                        <TableHead>Cuenta</TableHead>
                                        <TableHead>Categoría</TableHead>
                                        <TableHead className="text-right">Valor</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {datosDetallados?.estado_resultados.map((cuenta) => (
                                        <TableRow key={cuenta.id}>
                                            <TableCell className="hidden sm:table-cell font-mono text-sm">{cuenta.codigo}</TableCell>
                                            <TableCell className="font-medium">{cuenta.cuenta}</TableCell>
                                            <TableCell>
                                                {cuenta.categoria && (
                                                    <Badge variant="outline">{cuenta.categoria}</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right font-mono">
                                                {formatCurrency(cuenta.rubro_economico)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab: Análisis Vertical */}
                <TabsContent value="vertical" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Percent className="w-5 h-5" />
                                Análisis Vertical - Estado de Situación
                            </CardTitle>
                            <p className="text-sm text-muted-foreground">
                                Estructura porcentual de activos, pasivos y patrimonio
                            </p>
                        </CardHeader>
                        <CardContent>
                            <div className="mb-4">
                                <p className="text-sm font-medium text-muted-foreground">Total Activos</p>
                                <p className="text-2xl font-bold">{formatCurrency(analisisVertical?.estado_situacion.total_activos || 0)}</p>
                            </div>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="hidden sm:table-cell">Código</TableHead>
                                        <TableHead>Cuenta</TableHead>
                                        <TableHead className="text-right">Valor</TableHead>
                                        <TableHead className="text-right">% del Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {analisisVertical?.estado_situacion.cuentas.map((cuenta, idx) => (
                                        <TableRow key={idx}>
                                            <TableCell className="hidden sm:table-cell font-mono text-sm">{cuenta.codigo}</TableCell>
                                            <TableCell className="font-medium">{cuenta.cuenta}</TableCell>
                                            <TableCell className="text-right font-mono">
                                                {formatCurrency(cuenta.valor)}
                                            </TableCell>
                                            <TableCell className="text-right font-bold">
                                                {Number(cuenta.porcentaje || 0).toFixed(2)}%
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Percent className="w-5 h-5" />
                                Análisis Vertical - Estado de Resultados
                            </CardTitle>
                            <p className="text-sm text-muted-foreground">
                                Estructura porcentual de ingresos, costos y gastos
                            </p>
                        </CardHeader>
                        <CardContent>
                            <div className="mb-4">
                                <p className="text-sm font-medium text-muted-foreground">Total Ingresos</p>
                                <p className="text-2xl font-bold">{formatCurrency(analisisVertical?.estado_resultados.total_ingresos || 0)}</p>
                            </div>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="hidden sm:table-cell">Código</TableHead>
                                        <TableHead>Cuenta</TableHead>
                                        <TableHead className="text-right">Valor</TableHead>
                                        <TableHead className="text-right">% del Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {analisisVertical?.estado_resultados.cuentas.map((cuenta, idx) => (
                                        <TableRow key={idx}>
                                            <TableCell className="hidden sm:table-cell font-mono text-sm">{cuenta.codigo}</TableCell>
                                            <TableCell className="font-medium">{cuenta.cuenta}</TableCell>
                                            <TableCell className="text-right font-mono">
                                                {formatCurrency(cuenta.valor)}
                                            </TableCell>
                                            <TableCell className="text-right font-bold">
                                                {Number(cuenta.porcentaje || 0).toFixed(2)}%
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab: Análisis Horizontal */}
                <TabsContent value="horizontal" className="space-y-4">
                    {analisisHorizontal ? (
                        <>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Períodos Comparados</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-sm font-medium text-muted-foreground">Período Actual</p>
                                            <p className="text-lg font-bold">{analisisHorizontal.periodo_actual.nombre_archivo}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {new Date(analisisHorizontal.periodo_actual.fecha).toLocaleDateString('es-ES')}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-muted-foreground">Período Anterior</p>
                                            <p className="text-lg font-bold">{analisisHorizontal.periodo_anterior.nombre_archivo}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {new Date(analisisHorizontal.periodo_anterior.fecha).toLocaleDateString('es-ES')}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Análisis Horizontal - Estado de Situación</CardTitle>
                                    <p className="text-sm text-muted-foreground">
                                        Variaciones entre períodos
                                    </p>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Cuenta</TableHead>
                                                <TableHead className="text-right">Período Actual</TableHead>
                                                <TableHead className="text-right">Período Anterior</TableHead>
                                                <TableHead className="text-right">Variación $</TableHead>
                                                <TableHead className="text-right">Variación %</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {analisisHorizontal.estado_situacion.map((cuenta, idx) => (
                                                <TableRow key={idx}>
                                                    <TableCell className="font-medium">{cuenta.cuenta}</TableCell>
                                                    <TableCell className="text-right font-mono">
                                                        {formatCurrency(cuenta.periodo_actual)}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono">
                                                        {formatCurrency(cuenta.periodo_anterior)}
                                                    </TableCell>
                                                    <TableCell className={`text-right font-mono ${getVariationColor(cuenta.variacion_absoluta)}`}>
                                                        {formatCurrency(cuenta.variacion_absoluta)}
                                                    </TableCell>
                                                    <TableCell className={`text-right font-bold ${getVariationColor(cuenta.variacion_porcentual)}`}>
                                                        {Number(cuenta.variacion_porcentual || 0).toFixed(2)}%
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Análisis Horizontal - Estado de Resultados</CardTitle>
                                    <p className="text-sm text-muted-foreground">
                                        Variaciones entre períodos
                                    </p>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Cuenta</TableHead>
                                                <TableHead className="text-right">Período Actual</TableHead>
                                                <TableHead className="text-right">Período Anterior</TableHead>
                                                <TableHead className="text-right">Variación $</TableHead>
                                                <TableHead className="text-right">Variación %</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {analisisHorizontal.estado_resultados.map((cuenta, idx) => (
                                                <TableRow key={idx}>
                                                    <TableCell className="font-medium">{cuenta.cuenta}</TableCell>
                                                    <TableCell className="text-right font-mono">
                                                        {formatCurrency(cuenta.periodo_actual)}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono">
                                                        {formatCurrency(cuenta.periodo_anterior)}
                                                    </TableCell>
                                                    <TableCell className={`text-right font-mono ${getVariationColor(cuenta.variacion_absoluta)}`}>
                                                        {formatCurrency(cuenta.variacion_absoluta)}
                                                    </TableCell>
                                                    <TableCell className={`text-right font-bold ${getVariationColor(cuenta.variacion_porcentual)}`}>
                                                        {Number(cuenta.variacion_porcentual || 0).toFixed(2)}%
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </>
                    ) : (
                        <Card>
                            <CardContent className="py-12 text-center">
                                <p className="text-muted-foreground">
                                    Se necesitan al menos 2 cargas para realizar análisis horizontal
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
