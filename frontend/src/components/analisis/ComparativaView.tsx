import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import analisisService from "@/services/analisis.service";
import empresaService from "@/services/empresa.service";
import { Loader2, ArrowRightLeft } from "lucide-react";

export function ComparativaView() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [empresas, setEmpresas] = useState<any[]>([]);

    const [empresa1, setEmpresa1] = useState<string>("");
    const [empresa2, setEmpresa2] = useState<string>("");
    const [anio, setAnio] = useState<string>(new Date().getFullYear().toString());

    const [resultados, setResultados] = useState<any>(null);

    useEffect(() => {
        loadEmpresas();
    }, []);

    const loadEmpresas = async () => {
        try {
            const res = await empresaService.listarEmpresas();
            setEmpresas(res.empresas);
        } catch (error) {
            console.error(error);
        }
    };

    const handleComparar = async () => {
        if (!empresa1 || !empresa2) return;
        setLoading(true);
        try {
            const res = await analisisService.crearComparativa({
                empresa_1_id: parseInt(empresa1),
                empresa_2_id: parseInt(empresa2),
                anio: parseInt(anio)
            });
            setResultados(res.resultados);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.error || "No se pudo crear la comparativa",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const getEmpresaName = (id: string) => empresas.find(e => e.empresa_id.toString() === id)?.nombre || "Empresa";

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Comparativa Directa</CardTitle>
                    <CardDescription>Compara los indicadores financieros de dos empresas</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Empresa A</label>
                            <Select value={empresa1} onValueChange={setEmpresa1}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar..." />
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

                        <div className="flex justify-center pb-2">
                            <ArrowRightLeft className="text-muted-foreground" />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Empresa B</label>
                            <Select value={empresa2} onValueChange={setEmpresa2}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar..." />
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

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Año</label>
                            <Select value={anio} onValueChange={setAnio}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[2023, 2024, 2025, 2026].map(y => (
                                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="mt-4 flex justify-end">
                        <Button onClick={handleComparar} disabled={loading || !empresa1 || !empresa2}>
                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                            Generar Comparativa
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {resultados && (
                <Card>
                    <CardHeader>
                        <CardTitle>Resultados Comparativos ({anio})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Indicador</TableHead>
                                    <TableHead>{getEmpresaName(empresa1)}</TableHead>
                                    <TableHead>{getEmpresaName(empresa2)}</TableHead>
                                    <TableHead>Diferencia</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {Object.keys(resultados.diferencias).map((ratio) => (
                                    <TableRow key={ratio}>
                                        <TableCell className="font-medium">{ratio}</TableCell>
                                        <TableCell>{resultados.empresa_1[ratio]?.toFixed(2) || "N/A"}</TableCell>
                                        <TableCell>{resultados.empresa_2[ratio]?.toFixed(2) || "N/A"}</TableCell>
                                        <TableCell className={resultados.diferencias[ratio] > 0 ? "text-green-600" : "text-red-600"}>
                                            {resultados.diferencias[ratio]?.toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
