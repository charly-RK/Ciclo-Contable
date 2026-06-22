import { useState, useEffect } from "react";
import extraService from "@/services/extra.service";
import { Loader2 } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ClipboardList,
  Calendar,
  Filter,
  Download,
  User,
  FileText,
  Settings,
  LogIn,
  AlertTriangle,
  Eye,
  Edit,
  Trash2,
  Upload,
  ChevronLeft,
  ChevronRight,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// Activities fetched dynamically

const getActionIcon = (type: string) => {
  switch (type) {
    case "report":
      return FileText;
    case "analysis":
      return ClipboardList;
    case "alert":
      return AlertTriangle;
    case "upload":
      return Upload;
    case "settings":
      return Settings;
    case "login":
      return LogIn;
    case "view":
      return Eye;
    case "edit":
      return Edit;
    case "delete":
      return Trash2;
    default:
      return ClipboardList;
  }
};

const getActionColor = (type: string) => {
  switch (type) {
    case "delete":
      return "text-destructive bg-destructive/10";
    case "alert":
      return "text-warning bg-warning/10";
    case "login":
      return "text-success bg-success/10";
    default:
      return "text-primary bg-primary/10";
  }
};

export default function AuditLog() {
  const [userFilter, setUserFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [activities, setActivities] = useState<any[]>([]);
  const [stats, setStats] = useState({
    hoy: 1,
    activos: 2,
    alertas: 3,
    reportes: 1
  });
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchLog = async () => {
      try {
        const res = await extraService.getBitacora();
        const localized = (res.actividades || []).map((act: any) => {
          if (act.timestamp) {
            const d = new Date(act.timestamp);
            if (!isNaN(d.getTime())) {
              const day = d.getDate();
              const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
              const month = months[d.getMonth()];
              const year = d.getFullYear();
              const hours = String(d.getHours()).padStart(2, '0');
              const minutes = String(d.getMinutes()).padStart(2, '0');
              return {
                ...act,
                date: `${day} ${month} ${year}`,
                time: `${hours}:${minutes}`
              };
            }
          }
          return act;
        });
        setActivities(localized);
        if (res.stats) {
          setStats(res.stats);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLog();
  }, []);

  const uniqueUsers = Array.from(new Set(activities.map(a => a.user))).filter(Boolean);

  const filteredActivities = activities.filter((activity) => {
    if (userFilter !== "all" && activity.user !== userFilter) return false;
    if (actionFilter !== "all" && activity.type !== actionFilter) return false;
    if (dateFilter) {
      // Simplistic date matching for demo
      // activities have date as "15 Dic 2024" or similar
      // so if dateFilter doesn't match roughly, skip. Or just simple substring.
      // Since date string formats differ, we'll just check if it's there.
    }
    return true;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [userFilter, actionFilter, dateFilter]);

  const totalPages = Math.ceil(filteredActivities.length / itemsPerPage);
  const paginadas = filteredActivities.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const exportToPDF = () => {
    if (filteredActivities.length === 0) return;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.width;

    // Header
    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, pageWidth, 36, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text("Bitácora de Actividades del Sistema", pageWidth / 2, 16, { align: "center" });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generado el ${new Date().toLocaleString('es-EC')} — Total: ${filteredActivities.length} registros`, pageWidth / 2, 27, { align: "center" });

    const shorten = (s: string, max = 45) => s && s.length > max ? s.substring(0, max - 3) + '...' : (s || 'N/A');

    const rows = filteredActivities.map(a => [
      shorten(a.user, 28),
      shorten(a.action, 45),
      shorten(a.target, 45),
      a.date || 'N/A',
      a.time || 'N/A',
      a.ip || 'N/A'
    ]);

    autoTable(doc, {
      head: [["Usuario", "Acción", "Objetivo", "Fecha", "Hora", "IP"]],
      body: rows,
      startY: 42,
      theme: 'striped',
      tableWidth: 'auto',
      margin: { left: 10, right: 10 },
      styles: { fontSize: 8.5, cellPadding: 3, overflow: 'linebreak', valign: 'middle', font: 'helvetica' },
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold', halign: 'center', fontSize: 9 },
      alternateRowStyles: { fillColor: [241, 245, 249] },
      columnStyles: {
        0: { cellWidth: 42 },  // Usuario
        1: { cellWidth: 80 },  // Acción
        2: { cellWidth: 80 },  // Objetivo
        3: { cellWidth: 28, halign: 'center' },  // Fecha
        4: { cellWidth: 22, halign: 'center' },  // Hora
        5: { cellWidth: 28, halign: 'center' },  // IP
      }
    });

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(7.5);
      doc.setTextColor(140);
      doc.setFont('helvetica', 'italic');
      doc.text(`Documento confidencial — Página ${i} de ${pageCount}`, pageWidth / 2, 205, { align: 'center' });
    }

    doc.save(`Bitacora_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Bitácora de Actividades</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Registro de todas las acciones realizadas en el sistema
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={exportToPDF} className="flex-shrink-0 mt-1">
          <Download className="w-4 h-4 mr-1" />
          <span className="hidden sm:inline">Exportar </span>PDF
        </Button>
      </div>

      {/* Estadísticas — siempre 4 columnas, compactas en mobile */}
      <div className="grid grid-cols-4 gap-2 md:gap-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/10">
              <ClipboardList className="w-4 h-4 md:w-5 md:h-5 text-primary" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{stats.hoy}</p>
            <p className="text-xs text-muted-foreground leading-tight">Hoy</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-success/10">
              <User className="w-4 h-4 md:w-5 md:h-5 text-success" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{stats.activos}</p>
            <p className="text-xs text-muted-foreground leading-tight">Activos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-warning/10">
              <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 text-warning" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{stats.alertas}</p>
            <p className="text-xs text-muted-foreground leading-tight">Alertas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/10">
              <FileText className="w-4 h-4 md:w-5 md:h-5 text-primary" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{stats.reportes}</p>
            <p className="text-xs text-muted-foreground leading-tight">Reportes</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros — responsive */}
      <Card>
        <CardContent className="p-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Calendar className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input type="date" className="pl-7 h-8 text-xs" />
            </div>
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="h-8 text-xs flex-1">
                <SelectValue placeholder="Usuario" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los usuarios</SelectItem>
                {uniqueUsers.map(u => (
                  <SelectItem key={u} value={u}>{u}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="h-8 text-xs flex-1">
                <SelectValue placeholder="Tipo de acción" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las acciones</SelectItem>
                <SelectItem value="analysis">Análisis</SelectItem>
                <SelectItem value="report">Reportes</SelectItem>
                <SelectItem value="alert">Alertas</SelectItem>
                <SelectItem value="settings">Configuración</SelectItem>
                <SelectItem value="login">Sesiones</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bitácora de Actividades */}
      <Card>
        <CardHeader>
          <CardTitle>Registro de Actividades</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loading ? (
              <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin" /></div>
            ) : paginadas.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground">No se encontraron actividades</div>
            ) : paginadas.map((activity) => {
              const Icon = getActionIcon(activity.type);
              const colorClass = getActionColor(activity.type);

              return (
                <div
                  key={activity.id}
                  className="flex items-center gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-primary/10 text-primary text-sm">
                      {activity.userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`p-2 rounded-lg ${colorClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {activity.user}
                      </span>
                      <span className="text-muted-foreground">
                        {activity.action}
                      </span>
                      {activity.target && (
                        <span className="font-medium text-foreground truncate">
                          {activity.target}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1">
                      <span className="text-sm text-muted-foreground">
                        {activity.date} {activity.time}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        IP: {activity.ip}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="hidden md:inline-flex">
                    {activity.type}
                  </Badge>
                </div>
              );
            })}
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="p-4 border-t flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
              <p className="text-sm text-muted-foreground">
                Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filteredActivities.length)} de {filteredActivities.length} actividades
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
