import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import analisisService from "@/services/analisis.service";
import empresaService from "@/services/empresa.service";
import { FileText, Download, Loader2 } from "lucide-react";

export function ReportesView() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [empresas, setEmpresas] = useState<any[]>([]);
    const [selectedEmpresa, setSelectedEmpresa] = useState<string>("");
    const [reportes, setReportes] = useState<any[]>([]);

    useEffect(() => {
        loadEmpresas();
    }, []);

    useEffect(() => {
        if (selectedEmpresa) {
            loadReportes();
        }
    }, [selectedEmpresa]);

    const loadEmpresas = async () => {
        try {
            const res = await empresaService.listarEmpresas();
            setEmpresas(res.empresas);
        } catch (error) {
            console.error(error);
        }
    };

    const loadReportes = async () => {
        setLoading(true);
        try {
            const res = await analisisService.listarReportes(parseInt(selectedEmpresa));
            setReportes(res.reportes);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateReport = async (tipo: string) => {
        if (!selectedEmpresa) return;
        try {
            await analisisService.registrarReporte({
                empresa_id: parseInt(selectedEmpresa),
                tipo_reporte: tipo,
                formato: 'PDF'
            });
            toast({ title: "Éxito", description: "Reporte generado y registrado" });
            loadReportes();
        } catch (error) {
            toast({ title: "Error", description: "No se pudo generar el reporte", variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Historial de Reportes</CardTitle>
                    <CardDescription>Genera y consulta reportes de análisis financiero</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-4 items-end mb-6">
                        <div className="space-y-2 flex-1">
                            <label className="text-sm font-medium">Empresa</label>
                            <Select value={selectedEmpresa} onValueChange={setSelectedEmpresa}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar empresa" />
                                </SelectTrigger>
                                <SelectContent>
                                    {empresas.map(e => (
                                        <SelectItem key={e.empresa_id} value={e.empresa_id.toString()}>
                                            {e.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => handleGenerateReport('Ejecutivo')} disabled={!selectedEmpresa}>
                                <FileText className="w-4 h-4 mr-2" />
                                Reporte Ejecutivo
                            </Button>
                            <Button variant="outline" onClick={() => handleGenerateReport('Detallado')} disabled={!selectedEmpresa}>
                                <FileText className="w-4 h-4 mr-2" />
                                Reporte Detallado
                            </Button>
                        </div>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Fecha</TableHead>
                                <TableHead>Tipo</TableHead>
                                <TableHead>Generado Por</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-8">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                                    </TableCell>
                                </TableRow>
                            ) : reportes.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                                        {selectedEmpresa ? "No hay reportes generados" : "Selecciona una empresa para ver sus reportes"}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                reportes.map((reporte) => (
                                    <TableRow key={reporte.reporte_id}>
                                        <TableCell>{new Date(reporte.generado_en).toLocaleString()}</TableCell>
                                        <TableCell>{reporte.tipo_reporte}</TableCell>
                                        <TableCell>{reporte.usuario}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm">
                                                <Download className="w-4 h-4 mr-2" />
                                                Descargar
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
