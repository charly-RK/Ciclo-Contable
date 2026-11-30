import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  X,
  FileText,
  ArrowRight,
  Loader2,
  RefreshCw,
  Eye,
  BarChart3,
  AlertTriangle,
  Info,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import uploadService, { CargaResponse, CargaCalidad } from "@/services/carga.service";

interface UploadedFile {
  id?: number;
  name: string;
  size: number;
  status: "pending" | "uploading" | "processing" | "completed" | "error";
  progress: number;
  sheets?: string[];
  rows?: number;
  error?: string;
  empresaId?: number;
  calidad?: CargaCalidad;
  empresa?: { nombre: string; ruc: string };
}

export default function UploadPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [calidadModal, setCalidadModal] = useState<{ open: boolean; data: CargaCalidad | null; nombre: string }>({
    open: false,
    data: null,
    nombre: "",
  });

  useEffect(() => {
    loadExistingFiles();
  }, []);

  const loadExistingFiles = async () => {
    try {
      setIsLoading(true);
      const { cargas } = await uploadService.listarCargas();

      const loadedFiles: UploadedFile[] = cargas.map((carga) => ({
        id: carga.carga_id,
        name: carga.nombre_archivo,
        size: carga.tamano_archivo,
        status: carga.estado as any,
        progress: carga.progreso,
        sheets: carga.hojas_detectadas,
        rows: carga.filas_procesadas,
        error: carga.errores?.[0],
        empresaId: carga.empresa_id,  // ahora viene en to_dict()
      }));

      // Ordenar del más reciente al más antiguo (por id descendente) y tomar los 5 últimos
      loadedFiles.sort((a, b) => (b.id || 0) - (a.id || 0));
      setFiles(loadedFiles.slice(0, 5));
    } catch (error: any) {
      console.error("Error loading files:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const processFile = async (file: File) => {
    const validation = uploadService.validateFile(file);
    if (!validation.valid) {
      toast({
        title: "Error de validacion",
        description: validation.error,
        variant: "destructive",
        duration: 5000,
      });
      return;
    }

    const newFile: UploadedFile = {
      name: file.name,
      size: file.size,
      status: "uploading",
      progress: 0,
    };

    setFiles((prev) => [newFile, ...prev].slice(0, 5));

    try {
      const response: CargaResponse = await uploadService.uploadFile(file, (progress) => {
        setFiles((prev) =>
          prev.map((f) =>
            f.name === file.name && !f.id ? { ...f, progress } : f
          )
        );
      });

      setFiles((prev) =>
        prev.map((f) =>
          f.name === file.name && !f.id
            ? {
                id: response.carga_id,
                name: response.nombre_archivo,
                size: response.tamano_archivo,
                status: response.estado as any,
                progress: response.progreso,
                sheets: response.hojas_detectadas,
                rows: response.filas_procesadas,
                error: response.errores?.[0],
                empresaId: response.empresa_id,
                calidad: response.calidad,
                empresa: response.empresa,
              }
            : f
        )
      );

      // Mostrar modal de calidad automaticamente si fue exitoso
      if (response.calidad) {
        setCalidadModal({ open: true, data: response.calidad, nombre: response.nombre_archivo });
      }

      toast({
        title: "Archivo procesado",
        description: `${file.name} se ha cargado correctamente.`,
        duration: 4000,
      });
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.response?.data?.detalle ||
        "Error al subir archivo";

      setFiles((prev) =>
        prev.map((f) =>
          f.name === file.name && !f.id
            ? { ...f, status: "error", error: errorMsg }
            : f
        )
      );

      toast({
        title: "Error al subir archivo",
        description: errorMsg,
        variant: "destructive",
        duration: 6000,
      });
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      (file) =>
        file.name.endsWith(".xlsx") ||
        file.name.endsWith(".xls") ||
        file.name.endsWith(".csv")
    );

    if (droppedFiles.length === 0) {
      toast({
        title: "Archivos no validos",
        description: "Solo se permiten archivos XLSX, XLS y CSV",
        variant: "destructive",
      });
      return;
    }

    droppedFiles.forEach(processFile);
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach(processFile);
    }
    e.target.value = "";
  };

  const removeFile = async (file: UploadedFile) => {
    if (!file.id) {
      setFiles((prev) => prev.filter((f) => f.name !== file.name));
      return;
    }

    try {
      await uploadService.eliminarCarga(file.id);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      toast({ title: "Archivo eliminado", description: `${file.name} ha sido eliminado.` });
    } catch (error: any) {
      toast({
        title: "Error al eliminar",
        description: error.response?.data?.error || "No se pudo eliminar el archivo",
        variant: "destructive",
      });
    }
  };

  const completedFiles = files.filter((f) => f.status === "completed");

  const getCalidadScore = (calidad: CargaCalidad): number => {
    let score = 100;
    if (calidad.filas_nulas_corregidas > 0) score -= 10;
    if (calidad.warnings.length > 0) score -= calidad.warnings.length * 5;
    if (calidad.tipo_plantilla === "DESCONOCIDO") score -= 30;
    return Math.max(score, 0);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Cargar Archivos</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Sube estados financieros en formato Excel para analisis
          </p>
        </div>
        {completedFiles.length > 0 && (
          <Button
            size="sm"
            className="gradient-primary text-white shadow-glow flex-shrink-0 mt-1"
            onClick={() => navigate("/empresas")}
          >
            Ver Empresas
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        )}
      </div>

      {/* Zona de carga */}
      <Card
        className={`border-2 border-dashed transition-all duration-300 ${
          dragActive
            ? "border-primary bg-primary/5 scale-[1.02]"
            : "border-border hover:border-primary/50"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div
            className={`p-6 rounded-full mb-6 transition-all ${
              dragActive ? "bg-primary/20 scale-110" : "bg-muted"
            }`}
          >
            <Upload
              className={`w-12 h-12 transition-colors ${
                dragActive ? "text-primary" : "text-muted-foreground"
              }`}
            />
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">
            Arrastra tus archivos aqui
          </h3>
          <p className="text-muted-foreground mb-6">o haz clic para seleccionar archivos</p>
          <input
            type="file"
            id="file-upload"
            className="hidden"
            accept=".xlsx,.xls,.csv"
            multiple
            onChange={handleFileInput}
          />
          <label htmlFor="file-upload">
            <Button variant="outline" className="cursor-pointer" asChild>
              <span>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Seleccionar Archivos
              </span>
            </Button>
          </label>
          <p className="text-xs text-muted-foreground mt-4">
            Formatos soportados: XLSX, XLS, CSV (max. 20MB)
          </p>
        </CardContent>
      </Card>

      {/* Lista de archivos */}
      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Últimos Archivos Cargados ({files.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {files.map((file, index) => (
              <div
                key={file.id || `${file.name}-${index}`}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors"
              >
                {/* Icono */}
                <div className="p-1.5 rounded-lg bg-primary/10 flex-shrink-0">
                  <FileSpreadsheet className="w-5 h-5 text-primary" />
                </div>

                {/* Info compacta */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-medium text-sm text-foreground truncate max-w-[140px] md:max-w-xs">{file.name}</span>
                    <Badge
                      variant={
                        file.status === "completed" ? "default" :
                        file.status === "error" ? "destructive" : "secondary"
                      }
                      className="text-xs py-0 h-5"
                    >
                      {file.status === "completed" && <CheckCircle className="w-3 h-3 mr-1" />}
                      {file.status === "error" && <AlertCircle className="w-3 h-3 mr-1" />}
                      {file.status === "uploading" ? "Subiendo..."
                        : file.status === "processing" ? "Procesando..."
                        : file.status === "completed" ? "Completado"
                        : file.status === "error" ? "Error" : "Pendiente"}
                    </Badge>
                  </div>

                  {/* Metadatos — ocultos en mobile */}
                  {file.status === "completed" && (
                    <p className="hidden sm:block text-xs text-muted-foreground mt-0.5">
                      {file.sheets && `${file.sheets.length} hojas · `}
                      {file.rows && `${file.rows} filas · `}
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                      {file.empresa && ` · ${file.empresa.nombre}`}
                    </p>
                  )}

                  {(file.status === "uploading" || file.status === "processing") && (
                    <Progress value={file.progress} className="h-1.5 mt-1" />
                  )}

                  {file.status === "error" && file.error && (
                    <p className="text-xs text-destructive mt-0.5 truncate">{file.error}</p>
                  )}
                </div>

                {/* Acciones — iconos compactos */}
                <div className="flex items-center gap-0.5 flex-shrink-0">
                  {file.status === "completed" && file.calidad && (
                    <Button
                      variant="ghost" size="icon"
                      onClick={() => setCalidadModal({ open: true, data: file.calidad!, nombre: file.name })}
                      title="Ver calidad"
                      className="h-7 w-7 text-blue-500 hover:text-blue-600"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {file.status === "completed" && file.id && file.empresaId && (
                    <>
                      <Button
                        variant="ghost" size="icon"
                        onClick={() => navigate(`/empresas/${file.empresaId}/carga/${file.id}`)}
                        className="h-7 w-7 text-primary hover:text-primary"
                        title="Ver detalle"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        onClick={() => navigate(`/analisis/resultado/${file.id}?new=true`)}
                        className="h-7 w-7 text-green-600 hover:text-green-700"
                        title="Analizar"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost" size="icon"
                    onClick={() => removeFile(file)}
                    disabled={file.status === "uploading"}
                    title="Eliminar"
                    className="h-7 w-7"
                  >
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      

      {/* Modal de Calidad de Datos (HU-04) */}
      <Dialog
        open={calidadModal.open}
        onOpenChange={(open) => setCalidadModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Resumen de Calidad de Datos
            </DialogTitle>
            <DialogDescription className="truncate">{calidadModal.nombre}</DialogDescription>
          </DialogHeader>

          {calidadModal.data && (
            <div className="space-y-4 pt-2">
              {/* Puntaje de calidad */}
              <div className="text-center py-4 bg-muted/40 rounded-lg">
                {(() => {
                  const score = getCalidadScore(calidadModal.data);
                  const color =
                    score >= 80
                      ? "text-green-600"
                      : score >= 50
                      ? "text-yellow-600"
                      : "text-red-600";
                  const label =
                    score >= 80 ? "Calidad Alta" : score >= 50 ? "Calidad Media" : "Calidad Baja";
                  return (
                    <>
                      <div className={`text-4xl font-bold ${color}`}>{score}/100</div>
                      <div className={`text-sm font-medium mt-1 ${color}`}>{label}</div>
                    </>
                  );
                })()}
              </div>

              {/* Metricas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-muted/30 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Tipo de Plantilla</div>
                  <div className="font-semibold text-sm">
                    <Badge
                      variant={
                        calidadModal.data.tipo_plantilla === "COOPERATIVA"
                          ? "default"
                          : calidadModal.data.tipo_plantilla === "PARROQUIA"
                          ? "secondary"
                          : "destructive"
                      }
                    >
                      {calidadModal.data.tipo_plantilla}
                    </Badge>
                  </div>
                </div>

                <div className="p-3 bg-muted/30 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Hojas Detectadas</div>
                  <div className="font-semibold">{calidadModal.data.total_hojas}</div>
                </div>

                <div className="p-3 bg-muted/30 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Cuentas Situacion</div>
                  <div className="font-semibold">{calidadModal.data.cuentas_estado_situacion}</div>
                </div>

                <div className="p-3 bg-muted/30 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Cuentas Resultados</div>
                  <div className="font-semibold">{calidadModal.data.cuentas_estado_resultados}</div>
                </div>
              </div>

              {/* Valores nulos corregidos */}
              {calidadModal.data.filas_nulas_corregidas > 0 && (
                <div className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-yellow-800">
                    Se normalizaron{" "}
                    <strong>{calidadModal.data.filas_nulas_corregidas}</strong> valores vacios o
                    nulos automaticamente.
                  </p>
                </div>
              )}

              {/* Advertencias */}
              {calidadModal.data.warnings.length > 0 && (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-foreground">Advertencias</div>
                  {calidadModal.data.warnings.map((w, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 p-2 bg-muted/40 rounded text-xs text-muted-foreground"
                    >
                      <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                      {w}
                    </div>
                  ))}
                </div>
              )}

              {calidadModal.data.filas_nulas_corregidas === 0 &&
                calidadModal.data.warnings.length === 0 && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <p className="text-sm text-green-800">
                      Datos en perfecto estado. No se requirio ninguna correccion.
                    </p>
                  </div>
                )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
