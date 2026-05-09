import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, Trash2, Plus, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import periodoService, { PeriodoFiscal } from "@/services/periodo.service";
import { Badge } from "@/components/ui/badge";

interface PeriodoManagerProps {
    empresaId: number;
}

export function PeriodoManager({ empresaId }: PeriodoManagerProps) {
    const { toast } = useToast();
    const [periodos, setPeriodos] = useState<PeriodoFiscal[]>([]);
    const [loading, setLoading] = useState(false);

    // Form State
    const [newPeriodo, setNewPeriodo] = useState({
        tipo_periodo: "Anual",
        año: new Date().getFullYear(),
        mes: "",
        trimestre: "",
        fecha_inicio: "",
        fecha_fin: "",
        observaciones: ""
    });

    useEffect(() => {
        loadPeriodos();
    }, [empresaId]);

    const loadPeriodos = async () => {
        setLoading(true);
        try {
            const data = await periodoService.listarPeriodos(empresaId);
            setPeriodos(data.periodos);
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudieron cargar los periodos", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        // Validations
        if (!newPeriodo.fecha_inicio || !newPeriodo.fecha_fin) {
            toast({ title: "Error", description: "Fechas requeridas", variant: "destructive" });
            return;
        }

        try {
            await periodoService.crearPeriodo(empresaId, {
                ...newPeriodo,
                mes: newPeriodo.mes ? parseInt(newPeriodo.mes) : undefined,
                trimestre: newPeriodo.trimestre ? parseInt(newPeriodo.trimestre) : undefined,
                cerrado: false
            } as any);

            toast({ title: "Éxito", description: "Periodo creado correctamente" });
            loadPeriodos();
            // Reset form partially
            setNewPeriodo({ ...newPeriodo, fecha_inicio: "", fecha_fin: "", observaciones: "" });
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.error || "No se pudo crear el periodo",
                variant: "destructive"
            });
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await periodoService.eliminarPeriodo(id);
            toast({ title: "Éxito", description: "Periodo eliminado" });
            loadPeriodos();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.error || "No se pudo eliminar",
                variant: "destructive"
            });
        }
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg bg-muted/20">
                <div className="space-y-2">
                    <Label>Tipo de Periodo</Label>
                    <Select
                        value={newPeriodo.tipo_periodo}
                        onValueChange={(val) => setNewPeriodo({ ...newPeriodo, tipo_periodo: val })}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Anual">Anual</SelectItem>
                            <SelectItem value="Trimestral">Trimestral</SelectItem>
                            <SelectItem value="Mensual">Mensual</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Año</Label>
                    <Input
                        type="number"
                        value={newPeriodo.año}
                        onChange={(e) => setNewPeriodo({ ...newPeriodo, año: parseInt(e.target.value) })}
                    />
                </div>

                {newPeriodo.tipo_periodo === 'Mensual' && (
                    <div className="space-y-2">
                        <Label>Mes</Label>
                        <Select
                            value={newPeriodo.mes.toString()}
                            onValueChange={(val) => setNewPeriodo({ ...newPeriodo, mes: val })}
                        >
                            <SelectTrigger><SelectValue placeholder="Seleccionar mes" /></SelectTrigger>
                            <SelectContent>
                                {Array.from({ length: 12 }, (_, i) => (
                                    <SelectItem key={i + 1} value={(i + 1).toString()}>{new Date(0, i).toLocaleString('es', { month: 'long' })}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}

                {newPeriodo.tipo_periodo === 'Trimestral' && (
                    <div className="space-y-2">
                        <Label>Trimestre</Label>
                        <Select
                            value={newPeriodo.trimestre.toString()}
                            onValueChange={(val) => setNewPeriodo({ ...newPeriodo, trimestre: val })}
                        >
                            <SelectTrigger><SelectValue placeholder="Seleccionar trimestre" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="1">Q1 (Ene-Mar)</SelectItem>
                                <SelectItem value="2">Q2 (Abr-Jun)</SelectItem>
                                <SelectItem value="3">Q3 (Jul-Sep)</SelectItem>
                                <SelectItem value="4">Q4 (Oct-Dic)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}

                <div className="space-y-2">
                    <Label>Fecha Inicio</Label>
                    <Input
                        type="date"
                        value={newPeriodo.fecha_inicio}
                        onChange={(e) => setNewPeriodo({ ...newPeriodo, fecha_inicio: e.target.value })}
                    />
                </div>
                <div className="space-y-2">
                    <Label>Fecha Fin</Label>
                    <Input
                        type="date"
                        value={newPeriodo.fecha_fin}
                        onChange={(e) => setNewPeriodo({ ...newPeriodo, fecha_fin: e.target.value })}
                    />
                </div>

                <div className="md:col-span-2 flex justify-end">
                    <Button onClick={handleCreate}>
                        <Plus className="w-4 h-4 mr-2" />
                        Crear Periodo
                    </Button>
                </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Periodo</TableHead>
                            <TableHead>Fechas</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {periodos.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                                    No hay periodos registrados
                                </TableCell>
                            </TableRow>
                        ) : (
                            periodos.map((periodo) => (
                                <TableRow key={periodo.periodo_id}>
                                    <TableCell>
                                        <div className="font-medium">
                                            {periodo.tipo_periodo} {periodo.año}
                                            {periodo.trimestre && ` - Q${periodo.trimestre}`}
                                            {periodo.mes && ` - ${new Date(0, periodo.mes - 1).toLocaleString('es', { month: 'long' })}`}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">
                                        {new Date(periodo.fecha_inicio).toLocaleDateString()} - {new Date(periodo.fecha_fin).toLocaleDateString()}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={periodo.cerrado ? "secondary" : "outline"}>
                                            {periodo.cerrado ? "Cerrado" : "Abierto"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-destructive hover:text-destructive/90"
                                            onClick={() => handleDelete(periodo.periodo_id)}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
