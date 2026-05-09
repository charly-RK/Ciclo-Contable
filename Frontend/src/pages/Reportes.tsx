import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Download,
  Calendar,
  Building2,
  Filter,
  FileSpreadsheet,
  File,
  Eye,
  Loader2,
  ChevronRight,
  History,
  Search
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { useToast } from "@/hooks/use-toast";
import analisisService, { AnalisisListItem } from "@/services/analisis.service";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const reportTemplates = [
  {
    id: 1,
    name: "Análisis Completo",
    description: "Reporte detallado con todos los indicadores y análisis ML",
    icon: FileText,
  },
  {
    id: 2,
    name: "Resumen Ejecutivo",
    description: "Vista resumida para presentación a directivos",
    icon: File,
  },
  {
    id: 4,
    name: "Reporte de Alertas",
    description: "Listado detallado de alertas y casos sospechosos",
    icon: FileText,
  },
];

interface CompanyReportGroup {
  nombre_empresa: string;
  total_reports: number;
  last_report: AnalisisListItem;
  history: AnalisisListItem[];
}

export default function Reports() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [generating, setGenerating] = useState<number | null>(null);
  const [companyGroups, setCompanyGroups] = useState<CompanyReportGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");

  // Modal state
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<CompanyReportGroup | null>(null);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const data = await analisisService.listarTodosAnalisis();

      // Group by company
      const groups: { [key: string]: CompanyReportGroup } = {};

      data.analisis.forEach((item) => {
        if (!groups[item.nombre_empresa]) {
          groups[item.nombre_empresa] = {
            nombre_empresa: item.nombre_empresa,
            total_reports: 0,
            last_report: item,
            history: []
          };
        }

        groups[item.nombre_empresa].total_reports++;
        groups[item.nombre_empresa].history.push(item);

        // Update last report if this one is newer
        if (new Date(item.analizado_en) > new Date(groups[item.nombre_empresa].last_report.analizado_en)) {
          groups[item.nombre_empresa].last_report = item;
        }
      });

      // Sort history for each group
      Object.values(groups).forEach(group => {
        group.history.sort((a, b) => new Date(b.analizado_en).getTime() - new Date(a.analizado_en).getTime());
      });

      setCompanyGroups(Object.values(groups));
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los reportes",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateCompanyPDF = (group: CompanyReportGroup, templateName: string) => {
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
      pdf.text(templateName, pageWidth / 2, 20, { align: "center" });
      pdf.setFontSize(11);
      pdf.setFont("times", "normal");
      pdf.text("Sistema de Detección de Fraude ML", pageWidth / 2, 30, { align: "center" });

      y = 50;
      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(14);
      pdf.setFont("times", "bold");
      pdf.text(`Empresa: ${group.nombre_empresa}`, margin, y);
      y += 8;
      
      pdf.setFontSize(11);
      pdf.setFont("times", "normal");
      pdf.text(`Total de Documentos Analizados: ${group.total_reports}`, margin, y);
      y += 6;
      pdf.text(`Fecha de Generación: ${new Date().toLocaleString('es-ES')}`, margin, y);
      y += 12;

      // Resumen de Alertas si es necesario
      let filteredHistory = group.history;
      if (templateName === "Reporte de Alertas") {
         filteredHistory = group.history.filter(h => h.probabilidad_fraude >= 0.3);
         pdf.setTextColor(220, 38, 38);
         pdf.setFont("times", "bold");
         pdf.text(`Se encontraron ${filteredHistory.length} documentos con alertas.`, margin, y);
         pdf.setTextColor(0, 0, 0);
         y += 10;
      }

      pdf.setFontSize(14);
      pdf.setFont("times", "bold");
      pdf.text("Historial de Análisis", margin, y);
      y += 6;

      autoTable(pdf, {
        startY: y,
        head: [['Fecha', 'Documento', 'Probabilidad Fraude', 'Nivel de Riesgo']],
        body: filteredHistory.map(h => {
          const riskLabel = h.probabilidad_fraude >= 0.7 ? "Alto" : h.probabilidad_fraude >= 0.3 ? "Medio" : "Bajo";
          return [
            new Date(h.analizado_en).toLocaleDateString(),
            h.nombre_archivo || 'Desconocido',
            `${(h.probabilidad_fraude * 100).toFixed(1)}%`,
            riskLabel
          ];
        }),
        theme: 'striped',
        headStyles: { fillColor: [30, 41, 59] },
        margin: { left: margin, right: margin }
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

      pdf.save(`Reporte_${templateName.replace(/ /g, '_')}_${group.nombre_empresa.replace(/ /g, '_')}.pdf`);
      toast({ title: "Reporte Generado", description: "Descarga completada en formato PDF." });
    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "No se pudo generar el documento PDF", variant: "destructive" });
    }
  };

  const handleGenerateConfirm = async (empresaId: string) => {
    if (!generating) return;

    try {
      const template = reportTemplates.find(t => t.id === generating);
      const templateName = template?.name || 'Reporte General';
      
      const group = companyGroups.find(g => g.last_report.empresa_id.toString() === empresaId);
      if (group) {
         generateCompanyPDF(group, templateName);
      }

      await analisisService.registrarReporte({
        empresa_id: parseInt(empresaId),
        tipo_reporte: templateName,
        formato: 'PDF'
      });

      setGenerating(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo generar el reporte",
        variant: "destructive",
      });
    }
  };

  const handleGenerate = async (templateId: number) => {
    setGenerating(templateId);
  };

  const handleDownloadCompanyReport = (group: CompanyReportGroup) => {
    generateCompanyPDF(group, "Reporte General de Empresa");
  };

  const handleDownload = (cargaId: number) => {
    navigate(`/analisis/resultado/${cargaId}?download=true`);
  };

  const openHistory = (group: CompanyReportGroup) => {
    setSelectedCompany(group);
    setHistoryOpen(true);
  };

  const filteredGroups = companyGroups.filter(group => {
    const matchesSearch = group.nombre_empresa.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesDate = true;
    if (dateFilter) {
      matchesDate = group.last_report.analizado_en.startsWith(dateFilter);
    }
    
    let matchesRisk = true;
    if (riskFilter !== "all") {
      const risk = group.last_report.probabilidad_fraude;
      if (riskFilter === "high") matchesRisk = risk >= 0.7;
      if (riskFilter === "medium") matchesRisk = risk >= 0.3 && risk < 0.7;
      if (riskFilter === "low") matchesRisk = risk < 0.3;
    }
    
    return matchesSearch && matchesDate && matchesRisk;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Reportes</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Genera y descarga reportes de análisis financiero
          </p>
        </div>
      </div>

      {/* Generación rápida */}
      <Card>
        <CardHeader>
          <CardTitle>Generar Nuevo Reporte</CardTitle>
        </CardHeader>
        <CardContent>
          {/* 2 columnas en mobile, 3 en tablet+  */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {reportTemplates.map((template) => {
              const Icon = template.icon;
              return (
                <div
                  key={template.id}
                  className="p-3 md:p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-muted/50 transition-all cursor-pointer"
                  onClick={() => setGenerating(template.id)}
                >
                  <div className="flex flex-col sm:flex-row items-start gap-2">
                    <div className="p-1.5 rounded-lg bg-primary/10 flex-shrink-0">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-medium text-sm text-foreground leading-tight">{template.name}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-tight hidden sm:block">
                        {template.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={generating !== null} onOpenChange={(open) => !open && setGenerating(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Seleccionar Empresa</DialogTitle>
            <DialogDescription>Elige la empresa para generar el reporte</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Select onValueChange={(val) => handleGenerateConfirm(val)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar Empresa" />
              </SelectTrigger>
              <SelectContent>
                {companyGroups.map(g => (
                  <SelectItem key={g.nombre_empresa} value={g.last_report.empresa_id.toString()}>
                    {g.nombre_empresa}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </DialogContent>
      </Dialog>

      {/* Filtros */}
      <Card>
        <CardContent className="p-3 md:p-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar empresa..."
                className="pl-10 h-8 text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 sm:flex-none">
                <Calendar className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  type="date"
                  className="pl-7 h-8 text-xs sm:w-36"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>
              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger className="h-8 text-xs flex-1 sm:w-36">
                  <SelectValue placeholder="Riesgo" />
                </SelectTrigger>
                <SelectContent>
                <SelectItem value="all">Todos los riesgos</SelectItem>
                <SelectItem value="high">Riesgo Alto</SelectItem>
                <SelectItem value="medium">Riesgo Medio</SelectItem>
                <SelectItem value="low">Riesgo Bajo</SelectItem>
              </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de Reportes por Empresa */}
      <Card>
        <CardHeader>
          <CardTitle>Historial por Empresa</CardTitle>
          <CardDescription className="hidden sm:block">
            Visualiza y descarga reportes agrupados por empresa
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead className="hidden md:table-cell">Reportes</TableHead>
                <TableHead className="hidden sm:table-cell">Último Análisis</TableHead>
                <TableHead className="hidden sm:table-cell">Riesgo</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : filteredGroups.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No hay reportes generados
                  </TableCell>
                </TableRow>
              ) : (
                filteredGroups.map((group) => (
                  <TableRow key={group.nombre_empresa} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-primary/10 flex-shrink-0">
                          <Building2 className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-medium text-sm truncate block">{group.nombre_empresa}</span>
                          {/* Riesgo debajo del nombre en mobile */}
                          <span className="sm:hidden text-xs">
                            {
                              group.last_report.probabilidad_fraude >= 0.7 ? (
                                <span className="text-red-600 font-medium">Alto</span>
                              ) : group.last_report.probabilidad_fraude >= 0.3 ? (
                                <span className="text-yellow-600 font-medium">Medio</span>
                              ) : (
                                <span className="text-green-600 font-medium">Bajo</span>
                              )
                            }
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline" className="ml-1">{group.total_reports}</Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground text-xs">
                      {new Date(group.last_report.analizado_en).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge
                        variant={group.last_report.probabilidad_fraude >= 0.7 ? "destructive" : group.last_report.probabilidad_fraude >= 0.3 ? "secondary" : "default"}
                        className={group.last_report.probabilidad_fraude < 0.3 ? "bg-green-600 hover:bg-green-700" : ""}
                      >
                        {group.last_report.probabilidad_fraude >= 0.7 ? "Alto" : group.last_report.probabilidad_fraude >= 0.3 ? "Medio" : "Bajo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openHistory(group)} title="Ver Historial">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDownloadCompanyReport(group)} title="Descargar PDF">
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modal de Historial */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5" />
              Historial de Reportes - {selectedCompany?.nombre_empresa}
            </DialogTitle>
            <DialogDescription>
              Lista completa de análisis realizados para esta empresa
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead className="hidden sm:table-cell">Tipo</TableHead>
                  <TableHead className="hidden sm:table-cell">Riesgo Detectado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedCompany?.history.map((report) => (
                  <TableRow key={report.resultado_id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-sm">
                          {new Date(report.analizado_en).toLocaleDateString()}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(report.analizado_en).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {/* Riesgo visible solo en mobile */}
                        <div className="sm:hidden mt-1">
                          <Badge
                            variant={report.probabilidad_fraude >= 0.7 ? "destructive" : report.probabilidad_fraude >= 0.3 ? "secondary" : "default"}
                            className={`text-xs py-0 h-4 ${report.probabilidad_fraude < 0.3 ? "bg-green-600 hover:bg-green-700" : ""}`}
                          >
                            {report.probabilidad_fraude >= 0.7 ? "Alto" : report.probabilidad_fraude >= 0.3 ? "Medio" : "Bajo"}
                          </Badge>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant="outline">Análisis de Fraude</Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge
                        variant={
                          report.probabilidad_fraude >= 0.7 ? "destructive" :
                            report.probabilidad_fraude >= 0.3 ? "secondary" : "default"
                        }
                        className={
                          report.probabilidad_fraude < 0.3 ? "bg-green-600 hover:bg-green-700" : ""
                        }
                      >
                        {report.probabilidad_fraude >= 0.7 ? "Alto" :
                          report.probabilidad_fraude >= 0.3 ? "Medio" : "Bajo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1 sm:gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => navigate(`/analisis/resultado/${report.carga_id}`)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleDownload(report.carga_id)}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
