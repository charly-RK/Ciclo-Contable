import { useState, useEffect } from "react";
import { Loader2, Award, BarChart3 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import analisisService, { ModelMetrics } from "@/services/analisis.service";

interface ModelComparisonProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function ModelComparison({ open, onOpenChange }: ModelComparisonProps) {
    const [loading, setLoading] = useState(false);
    const [modelos, setModelos] = useState<ModelMetrics[]>([]);
    const [modeloSeleccionado, setModeloSeleccionado] = useState<string>("");
    const [razonamiento, setRazonamiento] = useState<string>("");
    const { toast } = useToast();

    useEffect(() => {
        if (open) {
            cargarMetricas();
        }
    }, [open]);

    const cargarMetricas = async () => {
        try {
            setLoading(true);
            const data = await analisisService.obtenerMetricasModelos();
            setModelos(data.modelos);
            setModeloSeleccionado(data.modelo_seleccionado);
            setRazonamiento(data.razonamiento);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.error || "Error al cargar métricas",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const formatModelName = (name: string) => {
        const names: Record<string, string> = {
            'random_forest': 'Random Forest',
            'logistic_regression': 'Logistic Regression',
            'decision_tree': 'Decision Tree',
            'svm': 'Support Vector Machine',
            'xgboost': 'XGBoost'
        };
        return names[name] || name;
    };

    const formatMetric = (value: number) => {
        return (value * 100).toFixed(2) + '%';
    };

    const getMetricColor = (value: number) => {
        if (value >= 0.9) return "text-green-600";
        if (value >= 0.7) return "text-yellow-600";
        return "text-red-600";
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <BarChart3 className="w-5 h-5" />
                        Comparación de Modelos de Machine Learning
                    </DialogTitle>
                    <DialogDescription>
                        Evaluación cuantitativa de modelos para detección de fraude
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Tabla Comparativa */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Métricas de Evaluación</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Modelo</TableHead>
                                            <TableHead className="text-center">Accuracy</TableHead>
                                            <TableHead className="text-center">Precision</TableHead>
                                            <TableHead className="text-center">Recall</TableHead>
                                            <TableHead className="text-center">F1-Score</TableHead>
                                            <TableHead className="text-center">AUC-ROC</TableHead>
                                            <TableHead className="text-center">Estado</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {modelos.map((modelo) => (
                                            <TableRow
                                                key={modelo.modelo}
                                                className={modelo.seleccionado ? "bg-primary/5" : ""}
                                            >
                                                <TableCell className="font-medium">
                                                    <div className="flex items-center gap-2">
                                                        {modelo.seleccionado && (
                                                            <Award className="w-4 h-4 text-yellow-600" />
                                                        )}
                                                        {formatModelName(modelo.modelo)}
                                                    </div>
                                                </TableCell>
                                                <TableCell className={`text-center font-mono ${getMetricColor(modelo.accuracy)}`}>
                                                    {formatMetric(modelo.accuracy)}
                                                </TableCell>
                                                <TableCell className={`text-center font-mono ${getMetricColor(modelo.precision)}`}>
                                                    {formatMetric(modelo.precision)}
                                                </TableCell>
                                                <TableCell className={`text-center font-mono ${getMetricColor(modelo.recall)}`}>
                                                    {formatMetric(modelo.recall)}
                                                </TableCell>
                                                <TableCell className={`text-center font-mono ${getMetricColor(modelo.f1_score)}`}>
                                                    {formatMetric(modelo.f1_score)}
                                                </TableCell>
                                                <TableCell className={`text-center font-mono ${getMetricColor(modelo.auc_roc)}`}>
                                                    {formatMetric(modelo.auc_roc)}
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    {modelo.seleccionado ? (
                                                        <Badge variant="default">Seleccionado</Badge>
                                                    ) : (
                                                        <Badge variant="outline">Evaluado</Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        {/* Información del Modelo Seleccionado */}
                        <Card className="border-primary">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Award className="w-5 h-5 text-yellow-600" />
                                    Modelo Seleccionado: {formatModelName(modeloSeleccionado)}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <h4 className="font-semibold mb-2">Criterio de Selección:</h4>
                                    <p className="text-sm text-muted-foreground">
                                        Score Ponderado = (F1-Score × 40%) + (AUC-ROC × 30%) + (Recall × 30%)
                                    </p>
                                </div>

                                {razonamiento && (
                                    <div>
                                        <h4 className="font-semibold mb-2">Justificación:</h4>
                                        <p className="text-sm text-muted-foreground leading-relaxed">
                                            {razonamiento}
                                        </p>
                                    </div>
                                )}

                                <div className="bg-muted/50 p-4 rounded-lg">
                                    <h4 className="font-semibold mb-2">Definición de Métricas:</h4>
                                    <ul className="text-sm text-muted-foreground space-y-1">
                                        <li><strong>Accuracy:</strong> Porcentaje de predicciones correctas</li>
                                        <li><strong>Precision:</strong> De los casos predichos como fraude, cuántos realmente lo son</li>
                                        <li><strong>Recall:</strong> De los casos reales de fraude, cuántos detectamos</li>
                                        <li><strong>F1-Score:</strong> Media armónica de Precision y Recall</li>
                                        <li><strong>AUC-ROC:</strong> Capacidad de discriminación del modelo</li>
                                    </ul>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
