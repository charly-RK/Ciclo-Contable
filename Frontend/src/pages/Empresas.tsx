import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Building2,
    ChevronLeft,
    ChevronRight,
    Search,
    Filter,
    MoreHorizontal,
    Eye,
    FileText,
    TrendingUp,
    AlertTriangle,
    CheckCircle,
    Loader2,
    X,
    Calendar,
    MapPin,
    Phone,
    Mail,
    FileSpreadsheet,
    Edit,
    Trash2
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
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import empresaService, { EmpresaResponse, EmpresaDetalleResponse } from "@/services/empresa.service";
import analisisService from "@/services/analisis.service";
import { EmpresaEditDialog } from "@/components/empresas/EmpresaEditDialog";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Extendemos la interfaz para incluir el análisis que ahora viene del backend
interface EmpresaWithAnalysis extends EmpresaResponse {
    ultimo_analisis?: {
        probabilidad_fraude: number;
        resultado_texto: string;
        analizado_en: string;
        carga_id: number;
    };
}

export default function Companies() {
    const [searchTerm, setSearchTerm] = useState("");
    const [filterDate, setFilterDate] = useState("");
    const [filterRisk, setFilterRisk] = useState("todos");
    const [empresas, setEmpresas] = useState<EmpresaWithAnalysis[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedEmpresa, setSelectedEmpresa] = useState<EmpresaDetalleResponse | null>(null);
    const [detailDialogOpen, setDetailDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [editingEmpresaId, setEditingEmpresaId] = useState<number | null>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [empresaToDelete, setEmpresaToDelete] = useState<{id: number, nombre: string} | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [filterStatus, setFilterStatus] = useState("todas");
    const itemsPerPage = 10;
    const { toast } = useToast();
    const navigate = useNavigate();

    useEffect(() => {
        cargarEmpresas();
    }, []);

    const cargarEmpresas = async () => {
        try {
            setLoading(true);
            const data = await empresaService.listarEmpresas();
            setEmpresas(data.empresas);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.error || "Error al cargar empresas",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const verDetalle = async (empresaId: number) => {
        try {
            // Obtener empresa para encontrar la última carga
            const empresaDetalle = await empresaService.obtenerEmpresa(empresaId);

            if (!empresaDetalle.cargas || empresaDetalle.cargas.length === 0) {
                toast({
                    title: "Sin cargas",
                    description: "Esta empresa no tiene cargas financieras",
                    variant: "destructive",
                });
                return;
            }

            // Obtener la última carga
            const ultimaCarga = empresaDetalle.cargas[0];

            // Navegar a la página de detalle
            navigate(`/empresas/${empresaId}/carga/${ultimaCarga.carga_id}`);

        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.error || "Error al cargar detalles",
                variant: "destructive",
            });
        }
    };

    const handleEdit = (empresaId: number) => {
        setEditingEmpresaId(empresaId);
        setEditDialogOpen(true);
    };

    const confirmDelete = (id: number, nombre: string) => {
        setEmpresaToDelete({id, nombre});
        setDeleteDialogOpen(true);
    };

    const handleDelete = async () => {
        if (!empresaToDelete) return;
        try {
            setLoading(true);
            await empresaService.eliminarEmpresa(empresaToDelete.id);
            toast({
                title: "Empresa eliminada",
                description: "La empresa y todos sus datos han sido eliminados correctamente.",
            });
            cargarEmpresas();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.error || "Error al eliminar la empresa",
                variant: "destructive",
            });
            setLoading(false);
        } finally {
            setDeleteDialogOpen(false);
            setEmpresaToDelete(null);
        }
    };

    const abrirDetallesEmpresa = async (empresaId: number) => {
        try {
            setLoadingDetail(true);
            setDetailDialogOpen(true);
            const empresaDetalle = await empresaService.obtenerEmpresa(empresaId);
            setSelectedEmpresa(empresaDetalle);
        } catch (error: any) {
            toast({
                title: "Error",
                description: "Error al cargar detalles de la empresa",
                variant: "destructive",
            });
            setDetailDialogOpen(false);
        } finally {
            setLoadingDetail(false);
        }
    };

    const generarReportePDF = async (empresa: EmpresaWithAnalysis) => {
        toast({ title: "Generando PDF", description: `Preparando reporte de ${empresa.nombre}...` });
        try {
            // Obtener historial de análisis de la empresa
            let historial: any[] = [];
            try {
                const data = await analisisService.listarTodosAnalisis();
                historial = (data.analisis || []).filter((a: any) => a.empresa_id === empresa.empresa_id);
            } catch { historial = []; }

            const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            const pageWidth = doc.internal.pageSize.width;

            doc.setFillColor(30, 41, 59);
            doc.rect(0, 0, pageWidth, 38, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(18);
            doc.setFont('helvetica', 'bold');
            doc.text('Reporte de Empresa', pageWidth / 2, 16, { align: 'center' });
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.text(`${empresa.nombre} — Generado: ${new Date().toLocaleString('es-EC')}`, pageWidth / 2, 28, { align: 'center' });

            let y = 46;
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(11);
            doc.setFont('helvetica', 'bold');
            doc.text('Datos de la Empresa', 14, y); y += 7;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            doc.text(`RUC: ${empresa.ruc || 'N/A'}`, 14, y); y += 5;
            doc.text(`Dirección: ${empresa.direccion || 'N/A'}`, 14, y); y += 5;
            doc.text(`Teléfono: ${empresa.telefono || 'N/A'}`, 14, y); y += 5;
            doc.text(`Email: ${empresa.email || 'N/A'}`, 14, y); y += 5;
            doc.text(`Total de cargas: ${empresa.total_cargas}`, 14, y); y += 10;

            if (historial.length > 0) {
                doc.setFontSize(11);
                doc.setFont('helvetica', 'bold');
                doc.text('Historial de Análisis', 14, y); y += 5;
                autoTable(doc, {
                    startY: y,
                    head: [['Archivo', 'Fecha', 'Analista', 'Riesgo %', 'Nivel']],
                    body: historial.map((h: any) => {
                        const pct = (h.probabilidad_fraude * 100).toFixed(1) + '%';
                        const nivel = h.probabilidad_fraude >= 0.7 ? 'ALTO' : h.probabilidad_fraude >= 0.3 ? 'MEDIO' : 'BAJO';
                        return [
                            (h.nombre_archivo || 'Desconocido').substring(0, 50),
                            new Date(h.analizado_en).toLocaleDateString('es-EC'),
                            h.nombre_usuario || 'N/A',
                            pct,
                            nivel
                        ];
                    }),
                    theme: 'striped',
                    margin: { left: 14, right: 14 },
                    styles: { fontSize: 8.5, cellPadding: 3, font: 'helvetica' },
                    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
                    alternateRowStyles: { fillColor: [241, 245, 249] },
                    columnStyles: {
                        0: { cellWidth: 90 },
                        1: { cellWidth: 30, halign: 'center' },
                        2: { cellWidth: 45 },
                        3: { cellWidth: 22, halign: 'center' },
                        4: { cellWidth: 22, halign: 'center' },
                    },
                    didParseCell: (data) => {
                        if (data.section === 'body' && data.column.index === 4) {
                            const v = data.cell.raw as string;
                            data.cell.styles.textColor = v === 'ALTO' ? [220, 38, 38] : v === 'MEDIO' ? [180, 100, 0] : [22, 163, 74];
                            data.cell.styles.fontStyle = 'bold';
                        }
                    }
                });
            } else {
                doc.setFontSize(10);
                doc.setFont('helvetica', 'italic');
                doc.setTextColor(120);
                doc.text('No hay análisis registrados para esta empresa.', 14, y);
            }

            const pageCount = doc.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(7.5);
                doc.setTextColor(140);
                doc.setFont('helvetica', 'italic');
                doc.text(`Documento confidencial — Página ${i} de ${pageCount}`, pageWidth / 2, 205, { align: 'center' });
            }

            doc.save(`Reporte_${empresa.nombre.replace(/ /g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
            toast({ title: 'Reporte Generado', description: 'PDF descargado correctamente.' });
        } catch (err) {
            console.error(err);
            toast({ title: 'Error', description: 'No se pudo generar el PDF', variant: 'destructive' });
        }
    };

    const sortedCompanies = [...empresas].sort((a, b) => b.empresa_id - a.empresa_id);

    const filteredCompanies = sortedCompanies.filter((empresa) => {
        const matchesSearch = empresa.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              empresa.ruc.toLowerCase().includes(searchTerm.toLowerCase());
        
        let matchesDate = true;
        if (filterDate && empresa.ultima_carga) {
            matchesDate = empresa.ultima_carga.startsWith(filterDate);
        } else if (filterDate && !empresa.ultima_carga) {
            matchesDate = false;
        }

        let matchesRisk = true;
        if (filterRisk !== 'todos' && empresa.ultimo_analisis) {
            const p = empresa.ultimo_analisis.probabilidad_fraude;
            if (filterRisk === 'alto') matchesRisk = p >= 0.7;
            else if (filterRisk === 'medio') matchesRisk = p >= 0.3 && p < 0.7;
            else if (filterRisk === 'bajo') matchesRisk = p < 0.3;
            else if (filterRisk === 'sin_analisis') matchesRisk = !empresa.ultimo_analisis;
        } else if (filterRisk === 'sin_analisis') {
            matchesRisk = !empresa.ultimo_analisis;
        }

        return matchesSearch && matchesDate && matchesRisk;
    });

    const totalPages = Math.ceil(filteredCompanies.length / itemsPerPage);
    const paginatedCompanies = filteredCompanies.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    // Reset pagination when filter or search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterDate, filterRisk]);

    const stats = [
        { label: "Total Empresas", value: empresas.length.toString(), icon: Building2, color: "text-primary" },
        {
            label: "Con Cargas",
            value: empresas.filter(e => e.total_cargas > 0).length.toString(),
            icon: CheckCircle,
            color: "text-success"
        },
        {
            label: "Procesando",
            value: empresas.filter(e => e.estado_ultima_carga === 'processing').length.toString(),
            icon: Loader2,
            color: "text-warning"
        },
        {
            label: "Con Errores",
            value: empresas.filter(e => e.estado_ultima_carga === 'error').length.toString(),
            icon: AlertTriangle,
            color: "text-destructive"
        },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Empresas</h1>
                    <p className="text-muted-foreground mt-1">
                        Gestión y análisis de empresas registradas
                    </p>
                </div>
                {/* <Button className="gradient-primary text-white">
                    <Building2 className="w-4 h-4 mr-2" />
                    Nueva Empresa
                </Button> */}
            </div>

            {/* Tarjetas de Estadísticas — siempre 4 columnas, compactas en mobile */}
            <div className="grid grid-cols-4 gap-2 md:gap-4">
                {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <Card key={stat.label}>
                            <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
                                <div className={`p-1.5 md:p-2 rounded-lg bg-muted ${stat.color}`}>
                                    <Icon className="w-4 h-4 md:w-5 md:h-5" />
                                </div>
                                <p className="text-lg md:text-2xl font-bold text-foreground leading-tight">{stat.value}</p>
                                <p className="text-xs text-muted-foreground leading-tight">{stat.label}</p>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {/* Filtros */}
            <Card>
                <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por nombre o RUC..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                type="date"
                                className="pl-10 w-full md:w-48"
                                value={filterDate}
                                onChange={(e) => setFilterDate(e.target.value)}
                                title="Filtrar por última carga"
                            />
                        </div>
                        {/* <Select value={filterRisk} onValueChange={setFilterRisk}>
                            <SelectTrigger className="w-full md:w-48">
                                <SelectValue placeholder="Nivel de Riesgo" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="todos">Todos los riesgos</SelectItem>
                                <SelectItem value="alto">Alto Riesgo (≥70%)</SelectItem>
                                <SelectItem value="medio">Riesgo Medio (30-69%)</SelectItem>
                                <SelectItem value="bajo">Bajo Riesgo (&lt;30%)</SelectItem>
                                <SelectItem value="sin_analisis">Sin Análisis</SelectItem>
                            </SelectContent>
                        </Select> */}
                    </div>
                </CardContent>
            </Card>

            {/* Tabla de Empresas */}
            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Empresa</TableHead>
                                <TableHead className="hidden md:table-cell">Total Cargas</TableHead>
                                <TableHead className="hidden sm:table-cell">Última Carga</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedCompanies.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                                        No se encontraron empresas
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedCompanies.map((empresa) => (
                                    <TableRow key={empresa.empresa_id} className="hover:bg-muted/50">
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                                                    <Building2 className="w-4 h-4 text-primary" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-medium text-sm leading-tight truncate">{empresa.nombre}</p>
                                                    {empresa.razon_social && (
                                                        <p className="text-xs text-muted-foreground truncate hidden sm:block">{empresa.razon_social}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            <Badge variant="outline">{empresa.total_cargas}</Badge>
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell text-muted-foreground text-xs">
                                            {empresa.ultima_carga
                                                ? new Date(empresa.ultima_carga).toLocaleDateString('es-ES', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })
                                                : 'Sin cargas'}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                {/* Ver Detalle directo — siempre visible */}
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 px-2 text-xs"
                                                    onClick={() => verDetalle(empresa.empresa_id)}
                                                >
                                                    <Eye className="w-3.5 h-3.5 mr-1" />
                                                    <span className="hidden sm:inline">Ver</span>
                                                </Button>
                                                {/* Dropdown para acciones adicionales */}
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                                            <MoreHorizontal className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => abrirDetallesEmpresa(empresa.empresa_id)}>
                                                            <Building2 className="w-4 h-4 mr-2" />
                                                            Detalles de la Empresa
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => generarReportePDF(empresa)}>
                                                            <FileText className="w-4 h-4 mr-2" />
                                                            Generar Reporte PDF
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem 
                                                            onClick={() => confirmDelete(empresa.empresa_id, empresa.nombre)}
                                                            className="text-destructive focus:text-destructive"
                                                        >
                                                            <Trash2 className="w-4 h-4 mr-2" />
                                                            Eliminar Empresa
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Paginación */}
            {totalPages > 1 && (
                <div className="p-4 border-t flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
                    <p className="text-sm text-muted-foreground">
                        Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filteredCompanies.length)} de {filteredCompanies.length} empresas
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

            {/* Dialog de Edición de Empresa */}
            <EmpresaEditDialog
                empresaId={editingEmpresaId}
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                onSuccess={() => {
                    setEditDialogOpen(false);
                    cargarEmpresas();
                }}
            />

            {/* Dialog de Detalles de Empresa */}
            <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Building2 className="w-5 h-5" />
                            Detalles de Empresa
                        </DialogTitle>
                        <DialogDescription>
                            Información completa y cargas financieras
                        </DialogDescription>
                    </DialogHeader>

                    {loadingDetail ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                    ) : selectedEmpresa ? (
                        <div className="space-y-6">
                            {/* Información General */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Información General</CardTitle>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <div className="flex items-start gap-2">
                                            <Building2 className="w-4 h-4 mt-1 text-muted-foreground" />
                                            <div>
                                                <p className="text-sm text-muted-foreground">Nombre</p>
                                                <p className="font-medium">{selectedEmpresa.nombre}</p>
                                            </div>
                                        </div>
                                        {selectedEmpresa.razon_social && (
                                            <div className="flex items-start gap-2">
                                                <FileText className="w-4 h-4 mt-1 text-muted-foreground" />
                                                <div>
                                                    <p className="text-sm text-muted-foreground">Razón Social</p>
                                                    <p className="font-medium">{selectedEmpresa.razon_social}</p>
                                                </div>
                                            </div>
                                        )}
                                        <div className="flex items-start gap-2">
                                            <FileText className="w-4 h-4 mt-1 text-muted-foreground" />
                                            <div>
                                                <p className="text-sm text-muted-foreground">RUC</p>
                                                <p className="font-mono font-medium">{selectedEmpresa.ruc}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        {selectedEmpresa.direccion && (
                                            <div className="flex items-start gap-2">
                                                <MapPin className="w-4 h-4 mt-1 text-muted-foreground" />
                                                <div>
                                                    <p className="text-sm text-muted-foreground">Dirección</p>
                                                    <p className="font-medium">{selectedEmpresa.direccion}</p>
                                                </div>
                                            </div>
                                        )}
                                        {selectedEmpresa.telefono && (
                                            <div className="flex items-start gap-2">
                                                <Phone className="w-4 h-4 mt-1 text-muted-foreground" />
                                                <div>
                                                    <p className="text-sm text-muted-foreground">Teléfono</p>
                                                    <p className="font-medium">{selectedEmpresa.telefono}</p>
                                                </div>
                                            </div>
                                        )}
                                        {selectedEmpresa.email_contacto && (
                                            <div className="flex items-start gap-2">
                                                <Mail className="w-4 h-4 mt-1 text-muted-foreground" />
                                                <div>
                                                    <p className="text-sm text-muted-foreground">Email</p>
                                                    <p className="font-medium">{selectedEmpresa.email_contacto}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Cargas Financieras */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center justify-between">
                                        <span>Cargas Financieras ({selectedEmpresa.total_cargas})</span>
                                        <Badge variant="outline">{selectedEmpresa.total_cargas} archivos</Badge>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {selectedEmpresa.cargas.length === 0 ? (
                                        <div className="text-center py-8 text-muted-foreground">
                                            <FileSpreadsheet className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                            <p>No hay cargas financieras registradas</p>
                                        </div>
                                    ) : (
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Archivo</TableHead>
                                                    <TableHead className="hidden md:table-cell">Fecha de Carga</TableHead>
                                                    <TableHead className="hidden sm:table-cell">Estado</TableHead>
                                                    <TableHead className="hidden lg:table-cell">Progreso</TableHead>
                                                    <TableHead className="hidden lg:table-cell">Filas</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {selectedEmpresa.cargas.map((carga) => (
                                                    <TableRow key={carga.carga_id}>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
                                                                <FileSpreadsheet className="w-4 h-4 text-primary flex-shrink-0" />
                                                                <div className="min-w-0">
                                                                    <span className="font-medium text-sm truncate block max-w-[150px] sm:max-w-none">{carga.nombre_archivo}</span>
                                                                    {/* Estado visible en mobile */}
                                                                    <div className="sm:hidden mt-0.5">
                                                                        <Badge
                                                                            variant={carga.estado === "completed" ? "default" : carga.estado === "processing" ? "secondary" : carga.estado === "error" ? "destructive" : "outline"}
                                                                            className="text-[10px] py-0 h-4"
                                                                        >
                                                                            {carga.estado === "completed" ? "Completado" : carga.estado === "processing" ? "Procesando" : carga.estado === "error" ? "Error" : "Pendiente"}
                                                                        </Badge>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                                                            {new Date(carga.fecha_carga).toLocaleDateString('es-ES', {
                                                                day: '2-digit',
                                                                month: 'short',
                                                                year: 'numeric',
                                                                hour: '2-digit',
                                                                minute: '2-digit'
                                                            })}
                                                        </TableCell>
                                                        <TableCell className="hidden sm:table-cell">
                                                            <Badge
                                                                variant={
                                                                    carga.estado === "completed"
                                                                        ? "default"
                                                                        : carga.estado === "processing"
                                                                            ? "secondary"
                                                                            : carga.estado === "error"
                                                                                ? "destructive"
                                                                                : "outline"
                                                                }
                                                            >
                                                                {carga.estado === "completed"
                                                                    ? "Completado"
                                                                    : carga.estado === "processing"
                                                                        ? "Procesando"
                                                                        : carga.estado === "error"
                                                                            ? "Error"
                                                                            : "Pendiente"}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="hidden lg:table-cell">
                                                            <div className="flex items-center gap-2">
                                                                <Progress value={carga.progreso} className="h-2 w-20" />
                                                                <span className="text-sm text-muted-foreground">{carga.progreso}%</span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                                                            {carga.filas_procesadas || 0}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    ) : null}
                </DialogContent>
            </Dialog>

            {/* Dialog de Confirmación de Eliminación */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Estás completamente seguro?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción no se puede deshacer. Se eliminará permanentemente la empresa 
                            <strong className="text-foreground"> {empresaToDelete?.nombre} </strong>
                            junto con todas sus cargas financieras, estados, ratios y resultados de análisis.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={loading}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={(e) => {
                                e.preventDefault();
                                handleDelete();
                            }}
                            className="bg-destructive hover:bg-destructive/90 text-white"
                            disabled={loading}
                        >
                            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                            Eliminar Permanentemente
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
