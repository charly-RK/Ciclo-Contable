import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    Building2,
    Search,
    TrendingUp,
    AlertTriangle,
    CheckCircle,
    Loader2,
    BarChart3,
    FileSpreadsheet,
    Eye,
    RefreshCw,
    FileText,
    Filter,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import empresaService, { EmpresaResponse } from "@/services/empresa.service";
import analisisService, { AnalisisListItem } from "@/services/analisis.service";
import ModelComparison from "../components/ModelComparison";

interface EmpresaConAnalisis extends EmpresaResponse {
    ultimo_analisis?: AnalisisListItem;
    total_analisis?: number;
    todos_analisis?: AnalisisListItem[];
}

export default function Analisis() {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [empresas, setEmpresas] = useState<EmpresaConAnalisis[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedEmpresaForAnalysis, setSelectedEmpresaForAnalysis] = useState<EmpresaConAnalisis | null>(null);
    const [showModelComparison, setShowModelComparison] = useState(false);
    const { toast } = useToast();
    const navigate = useNavigate();

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        try {
            setLoading(true);

            // Cargar empresas
            const { empresas: empresasData } = await empresaService.listarEmpresas();

            // Cargar análisis para cada empresa
            const empresasConAnalisis = await Promise.all(
                empresasData.map(async (empresa) => {
                    try {
                        const { analisis, total } = await analisisService.listarAnalisisEmpresa(empresa.empresa_id);
                        return {
                            ...empresa,
                            ultimo_analisis: analisis[0] || undefined,
                            total_analisis: total,
                            todos_analisis: analisis
                        };
                    } catch {
                        return empresa;
                    }
                })
            );

            setEmpresas(empresasConAnalisis);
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

    const filteredEmpresas = empresas.filter((empresa) => {
        const matchesSearch = empresa.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              empresa.ruc.toLowerCase().includes(searchTerm.toLowerCase());
        
        let matchesStatus = true;
        if (statusFilter !== "all") {
            const risk = empresa.ultimo_analisis?.probabilidad_fraude;
            if (statusFilter === "high_risk") matchesStatus = risk !== undefined && risk >= 0.7;
            if (statusFilter === "medium_risk") matchesStatus = risk !== undefined && risk >= 0.3 && risk < 0.7;
            if (statusFilter === "low_risk") matchesStatus = risk !== undefined && risk < 0.3;
            if (statusFilter === "pending") matchesStatus = risk === undefined;
        }

        return matchesSearch && matchesStatus;
    });

    // Calcular estadísticas
    const empresasAnalizadas = empresas.filter(e => e.ultimo_analisis);
    const altoRiesgo = empresasAnalizadas.filter(e =>
        e.ultimo_analisis && e.ultimo_analisis.probabilidad_fraude >= 0.7
    ).length;
    const medioRiesgo = empresasAnalizadas.filter(e =>
        e.ultimo_analisis &&
        e.ultimo_analisis.probabilidad_fraude >= 0.3 &&
        e.ultimo_analisis.probabilidad_fraude < 0.7
    ).length;
    const bajoRiesgo = empresasAnalizadas.filter(e =>
        e.ultimo_analisis && e.ultimo_analisis.probabilidad_fraude < 0.3
    ).length;

    const getRiskColor = (probabilidad: number) => {
        if (probabilidad >= 0.7) return "text-red-600";
        if (probabilidad >= 0.3) return "text-yellow-600";
        return "text-green-600";
    };

    const getRiskBadgeVariant = (probabilidad: number): "destructive" | "default" | "secondary" => {
        if (probabilidad >= 0.7) return "destructive";
        if (probabilidad >= 0.3) return "secondary";
        return "default";
    };

    const getRiskText = (probabilidad: number) => {
        if (probabilidad >= 0.7) return "Alto Riesgo";
        if (probabilidad >= 0.3) return "Medio Riesgo";
        return "Bajo Riesgo";
    };

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-tight">Análisis de Fraude</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Detección automática con Machine Learning
                    </p>
                </div>
            </div>

            {/* Estadísticas — siempre 4 columnas, compactas en mobile */}
            <div className="grid grid-cols-4 gap-2 md:gap-4">
                <Card>
                    <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
                        <div className="p-1.5 md:p-2 rounded-lg bg-primary/10">
                            <Building2 className="w-4 h-4 md:w-5 md:h-5 text-primary" />
                        </div>
                        <p className="text-lg md:text-2xl font-bold leading-tight">{empresasAnalizadas.length}</p>
                        <p className="text-xs text-muted-foreground leading-tight">Total</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
                        <div className="p-1.5 md:p-2 rounded-lg bg-red-100">
                            <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 text-red-600" />
                        </div>
                        <p className="text-lg md:text-2xl font-bold text-red-600 leading-tight">{altoRiesgo}</p>
                        <p className="text-xs text-muted-foreground leading-tight">Alto</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
                        <div className="p-1.5 md:p-2 rounded-lg bg-yellow-100">
                            <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-yellow-600" />
                        </div>
                        <p className="text-lg md:text-2xl font-bold text-yellow-600 leading-tight">{medioRiesgo}</p>
                        <p className="text-xs text-muted-foreground leading-tight">Medio</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
                        <div className="p-1.5 md:p-2 rounded-lg bg-green-100">
                            <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-green-600" />
                        </div>
                        <p className="text-lg md:text-2xl font-bold text-green-600 leading-tight">{bajoRiesgo}</p>
                        <p className="text-xs text-muted-foreground leading-tight">Bajo</p>
                    </CardContent>
                </Card>
            </div>

            {/* Búsqueda */}
            <Card>
                <CardHeader>
                    <CardTitle>Empresas Analizadas</CardTitle>
                </CardHeader>
                <CardContent>
                    {/* Search y filtro responsive */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                            <Input
                                placeholder="Buscar empresa..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <Filter className="w-4 h-4 mr-2" />
                                <SelectValue placeholder="Nivel de Riesgo" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos</SelectItem>
                                <SelectItem value="high_risk">Alto Riesgo</SelectItem>
                                <SelectItem value="medium_risk">Medio Riesgo</SelectItem>
                                <SelectItem value="low_risk">Bajo Riesgo</SelectItem>
                                <SelectItem value="pending">Pendiente</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Empresa</TableHead>
                                    <TableHead className="hidden sm:table-cell">Último Análisis</TableHead>
                                    <TableHead className="hidden md:table-cell">Nivel de Riesgo</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredEmpresas.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                                            No se encontraron empresas
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredEmpresas.map((empresa) => (
                                        <TableRow key={empresa.empresa_id} className="hover:bg-muted/50">
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                                                        <Building2 className="w-4 h-4 text-primary" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-sm truncate">{empresa.nombre}</p>
                                                        {/* Riesgo en mobile debajo del nombre */}
                                                        {empresa.ultimo_analisis && (
                                                            <p className="text-xs sm:hidden">
                                                                <span className={getRiskColor(empresa.ultimo_analisis.probabilidad_fraude)}>
                                                                    {(empresa.ultimo_analisis.probabilidad_fraude * 100).toFixed(0)}%
                                                                </span>
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                                                {empresa.ultimo_analisis
                                                    ? new Date(empresa.ultimo_analisis.analizado_en).toLocaleDateString('es-ES', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        year: 'numeric',
                                                    })
                                                    : 'Sin análisis'}
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell">
                                                {empresa.ultimo_analisis ? (
                                                    <div className="flex items-center gap-2 w-36">
                                                        <Progress
                                                            value={empresa.ultimo_analisis.probabilidad_fraude * 100}
                                                            className={`h-2 flex-1 ${empresa.ultimo_analisis.probabilidad_fraude >= 0.7
                                                                ? "[&>div]:bg-red-600"
                                                                : empresa.ultimo_analisis.probabilidad_fraude >= 0.3
                                                                    ? "[&>div]:bg-yellow-600"
                                                                    : "[&>div]:bg-green-600"
                                                                }`}
                                                        />
                                                        <span className={`text-xs font-medium ${getRiskColor(empresa.ultimo_analisis.probabilidad_fraude)}`}>
                                                            {(empresa.ultimo_analisis.probabilidad_fraude * 100).toFixed(1)}%
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-sm text-muted-foreground">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    {empresa.ultimo_analisis && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 px-2 text-xs"
                                                            onClick={() => setSelectedEmpresaForAnalysis(empresa)}
                                                            title="Ver Reportes Detallados"
                                                        >
                                                            <FileText className="w-3.5 h-3.5 mr-1" />
                                                            <span className="hidden sm:inline">Reportes</span>
                                                        </Button>
                                                    )}
                                                    {!empresa.ultimo_analisis && (
                                                        <Badge variant="outline" className="text-xs">Pendiente</Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Dialog Reportes Detallados por Documento */}
            <Dialog open={!!selectedEmpresaForAnalysis} onOpenChange={() => setSelectedEmpresaForAnalysis(null)}>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader className="pr-8">
                        <DialogTitle className="pr-4 leading-tight">Documentos Analizados - {selectedEmpresaForAnalysis?.nombre}</DialogTitle>
                        <DialogDescription className="mt-1">
                            Seleccione un documento para ver su reporte detallado.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Archivo</TableHead>
                                    <TableHead className="hidden sm:table-cell">Fecha de Análisis</TableHead>
                                    <TableHead className="hidden sm:table-cell">Nivel de Riesgo</TableHead>
                                    <TableHead className="text-right">Acción</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {selectedEmpresaForAnalysis?.todos_analisis?.map(a => (
                                    <TableRow key={a.resultado_id}>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <FileSpreadsheet className="w-4 h-4 text-primary flex-shrink-0" />
                                                <div className="min-w-0">
                                                    <span className="font-medium text-sm truncate block max-w-[150px] sm:max-w-none">{a.nombre_archivo || 'Archivo Desconocido'}</span>
                                                    <div className="sm:hidden mt-0.5">
                                                        <Badge variant={getRiskBadgeVariant(a.probabilidad_fraude)} className="text-[10px] py-0 h-4">
                                                            {getRiskText(a.probabilidad_fraude)}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                                            {new Date(a.analizado_en).toLocaleDateString('es-ES', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell">
                                            <Badge variant={getRiskBadgeVariant(a.probabilidad_fraude)}>
                                                {getRiskText(a.probabilidad_fraude)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8 sm:w-auto sm:px-3"
                                                onClick={() => navigate(`/analisis/resultado/${a.carga_id}`)}
                                                title="Ver Detalle"
                                            >
                                                <Eye className="w-4 h-4 sm:mr-2" />
                                                <span className="hidden sm:inline">Ver Detalle</span>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {(!selectedEmpresaForAnalysis?.todos_analisis || selectedEmpresaForAnalysis.todos_analisis.length === 0) && (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center text-muted-foreground py-4">
                                            No hay análisis disponibles para esta empresa.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </DialogContent>
            </Dialog>

        </div>
    );
}
