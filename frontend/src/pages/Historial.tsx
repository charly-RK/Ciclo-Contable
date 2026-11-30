import { useState, useEffect } from "react";
import {
  History as HistoryIcon,
  Calendar,
  Filter,
  Download,
  Eye,
  Building2,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Clock,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import analisisService, { AnalisisListItem } from "@/services/analisis.service";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function History() {
  const [dateFilterStart, setDateFilterStart] = useState("");
  const [dateFilterEnd, setDateFilterEnd] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [empresaFilter, setEmpresaFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [analyses, setAnalyses] = useState<(AnalisisListItem & { nombre_empresa: string, nombre_archivo?: string })[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [dateFilterStart, dateFilterEnd, statusFilter, empresaFilter]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await analisisService.listarTodosAnalisis();
      setAnalyses(data.analisis);
    } catch (error) {
      console.error("Error loading history:", error);
      toast({
        title: "Error",
        description: "No se pudo cargar el historial de análisis",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.width; // 297mm landscape

    // Header
    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, pageWidth, 36, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text("Historial de Análisis de Fraude", pageWidth / 2, 16, { align: "center" });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generado el ${new Date().toLocaleString('es-EC')} - Total: ${filteredAnalyses.length} registros`, pageWidth / 2, 27, { align: "center" });

    // Acortar nombre de archivo a max 40 chars
    const shorten = (s: string, max = 40) => s && s.length > max ? s.substring(0, max - 3) + '...' : s;

    const tableData = filteredAnalyses.map(analysis => [
      shorten(analysis.nombre_archivo || "Desconocido"),
      shorten(analysis.nombre_empresa || "Desconocida", 28),
      formatDate(analysis.analizado_en),
      analysis.nombre_usuario || "N/A",
      (analysis.probabilidad_fraude * 100).toFixed(1) + "%",
      analysis.duracion || "N/A",
      analysis.probabilidad_fraude >= 0.7 ? "ALTO" : analysis.probabilidad_fraude >= 0.3 ? "MEDIO" : "BAJO"
    ]);

    autoTable(doc, {
      head: [["Archivo", "Empresa", "Fecha", "Analista", "Riesgo %", "Durac.", "Nivel"]],
      body: tableData,
      startY: 42,
      theme: 'striped',
      tableWidth: 'auto',
      margin: { left: 10, right: 10 },
      styles: {
        fontSize: 8.5,
        cellPadding: 3,
        overflow: 'linebreak',
        valign: 'middle',
        font: 'helvetica'
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: 255,
        fontStyle: 'bold',
        halign: 'center',
        fontSize: 9
      },
      alternateRowStyles: { fillColor: [241, 245, 249] },
      columnStyles: {
        0: { cellWidth: 80 },  // Archivo
        1: { cellWidth: 58 },  // Empresa
        2: { cellWidth: 28, halign: 'center' },  // Fecha
        3: { cellWidth: 36 },  // Analista
        4: { cellWidth: 20, halign: 'center' },  // Riesgo %
        5: { cellWidth: 18, halign: 'center' },  // Duración
        6: { cellWidth: 18, halign: 'center' },  // Nivel
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 6) {
          const v = data.cell.raw as string;
          data.cell.styles.textColor =
            v === 'ALTO' ? [220, 38, 38] :
            v === 'MEDIO' ? [180, 120, 0] :
            [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.section === 'body' && data.column.index === 4) {
          const v = parseFloat((data.cell.raw as string).replace('%', ''));
          data.cell.styles.textColor =
            v >= 70 ? [220, 38, 38] :
            v >= 30 ? [180, 120, 0] :
            [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(7.5);
      doc.setTextColor(140);
      doc.setFont('helvetica', 'italic');
      doc.text(`Documento confidencial — Página ${i} de ${pageCount}`, pageWidth / 2, 205, { align: "center" });
    }

    doc.save(`Historial_Analisis_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const uniqueEmpresas = Array.from(new Set(analyses.map(a => a.nombre_empresa))).filter(Boolean);

  const filteredAnalyses = analyses.filter((analysis) => {
    let matchesDate = true;
    if (dateFilterStart || dateFilterEnd) {
      const aDate = new Date(analysis.analizado_en).getTime();
      if (dateFilterStart) {
        matchesDate = matchesDate && aDate >= new Date(dateFilterStart).getTime();
      }
      if (dateFilterEnd) {
        matchesDate = matchesDate && aDate <= new Date(dateFilterEnd).getTime() + 86400000;
      }
    }

    let matchesEmpresa = empresaFilter === "all" ? true : analysis.nombre_empresa === empresaFilter;

    let matchesStatus = true;
    if (statusFilter !== "all") {
      const risk = analysis.probabilidad_fraude;
      if (statusFilter === "high_risk") matchesStatus = risk >= 0.7;
      if (statusFilter === "medium_risk") matchesStatus = risk >= 0.3 && risk < 0.7;
      if (statusFilter === "low_risk") matchesStatus = risk < 0.3;
    }

    return matchesDate && matchesEmpresa && matchesStatus;
  });

  const totalPages = Math.ceil(filteredAnalyses.length / itemsPerPage);
  const paginatedAnalyses = filteredAnalyses.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getRiskColor = (probabilidad: number) => {
    if (probabilidad >= 0.7) return "text-destructive";
    if (probabilidad >= 0.3) return "text-warning";
    return "text-success";
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString("es-ES", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Historial de Análisis</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Registro completo de todos los análisis realizados
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={exportPDF} className="flex-shrink-0 mt-1">
          <Download className="w-4 h-4 mr-1" />
          <span className="hidden sm:inline">Exportar </span>PDF
        </Button>
      </div>

      {/* Tarjetas de Estadísticas — siempre 4 columnas, compactas en mobile */}
      <div className="grid grid-cols-4 gap-2 md:gap-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/10">
              <HistoryIcon className="w-4 h-4 md:w-5 md:h-5 text-primary" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{analyses.length}</p>
            <p className="text-xs text-muted-foreground leading-tight">Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-green-500/10">
              <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-green-500" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">
              {analyses.filter(a => a.probabilidad_fraude < 0.3).length}
            </p>
            <p className="text-xs text-muted-foreground leading-tight">Bajo</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-yellow-500/10">
              <Clock className="w-4 h-4 md:w-5 md:h-5 text-yellow-500" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">
              {analyses.filter(a => a.probabilidad_fraude >= 0.3 && a.probabilidad_fraude < 0.7).length}
            </p>
            <p className="text-xs text-muted-foreground leading-tight">Medio</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-destructive/10">
              <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 text-destructive" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">
              {analyses.filter(a => a.probabilidad_fraude >= 0.7).length}
            </p>
            <p className="text-xs text-muted-foreground leading-tight">Alto</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros — responsive */}
      <Card>
        <CardContent className="p-3 md:p-4">
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Fechas en una fila en desktop, dos columnas o apiladas en mobile */}
            <div className="flex flex-col xs:flex-row sm:flex-row gap-2 flex-1">
              <div className="flex items-center gap-2 flex-1">
                <span className="text-xs text-muted-foreground w-10">Desde:</span>
                <div className="relative flex-1">
                  <Calendar className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                  <Input
                    type="date"
                    className="pl-7 text-xs h-8 w-full"
                    value={dateFilterStart}
                    onChange={(e) => setDateFilterStart(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 flex-1">
                <span className="text-xs text-muted-foreground w-10">Hasta:</span>
                <div className="relative flex-1">
                  <Calendar className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                  <Input
                    type="date"
                    className="pl-7 text-xs h-8 w-full"
                    value={dateFilterEnd}
                    onChange={(e) => setDateFilterEnd(e.target.value)}
                  />
                </div>
              </div>
            </div>
            {/* Selectores */}
            <div className="flex flex-col xs:flex-row sm:flex-row gap-2 flex-1">
              <Select value={empresaFilter} onValueChange={setEmpresaFilter}>
                <SelectTrigger className="flex-1 h-8 text-xs w-full">
                  <SelectValue placeholder="Empresa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las Empresas</SelectItem>
                  {uniqueEmpresas.map(empresa => (
                    <SelectItem key={empresa} value={empresa}>{empresa}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="flex-1 h-8 text-xs w-full">
                  <SelectValue placeholder="Nivel de Riesgo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="low_risk">Bajo Riesgo</SelectItem>
                  <SelectItem value="medium_risk">Riesgo Medio</SelectItem>
                  <SelectItem value="high_risk">Alto Riesgo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Línea de Tiempo */}
      <Card>
        <CardHeader>
          <CardTitle>Línea de Tiempo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {paginatedAnalyses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No se encontraron análisis con los filtros seleccionados.
              </div>
            ) : (
              paginatedAnalyses.map((analysis, index) => (
                <div key={analysis.resultado_id} className="relative flex gap-3">
                  {index !== paginatedAnalyses.length - 1 && (
                    <div className="absolute left-4 top-10 bottom-0 w-px bg-border" />
                  )}
                  {/* Icono riesgo */}
                  <div
                    className={`relative z-10 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${analysis.probabilidad_fraude >= 0.7
                        ? "bg-destructive/10 text-destructive"
                        : analysis.probabilidad_fraude >= 0.3
                          ? "bg-yellow-500/10 text-yellow-500"
                          : "bg-green-500/10 text-green-500"
                      }`}
                  >
                    {analysis.probabilidad_fraude >= 0.7 ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : analysis.probabilidad_fraude >= 0.3 ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                  </div>
                  {/* Card compacta — sin overflow */}
                  <div
                    className="flex-1 min-w-0 bg-muted/30 rounded-lg p-3 hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/analisis/resultado/${analysis.carga_id}`)}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1 rounded bg-primary/10 flex-shrink-0">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-sm text-foreground truncate">
                            {analysis.nombre_archivo || "Archivo Desconocido"}
                          </h4>
                          <p className="text-xs text-muted-foreground truncate">
                            {analysis.nombre_usuario || "Desconocido"}
                          </p>
                          <p className="text-xs font-medium text-primary truncate">
                            {analysis.nombre_empresa || "Empresa Desconocida"}
                          </p>
                        </div>
                      </div>
                      {/* Fecha — oculta en mobile tiny */}
                      <div className="text-right flex-shrink-0 hidden sm:block">
                        <p className="text-xs font-medium">{formatDate(analysis.analizado_en)}</p>
                        <p className="text-xs text-muted-foreground">{formatTime(analysis.analizado_en)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary" className="text-xs py-0 h-5">Completado</Badge>
                      <span className={`text-xs font-medium ${getRiskColor(analysis.probabilidad_fraude)}`}>
                        Riesgo: {(analysis.probabilidad_fraude * 100).toFixed(0)}%
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {analysis.duracion || "N/A"}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          
          {/* Paginación */}
          {totalPages > 1 && (
            <div className="p-4 border-t flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
              <p className="text-sm text-muted-foreground">
                Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filteredAnalyses.length)} de {filteredAnalyses.length} análisis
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
    </div>
  );
}
