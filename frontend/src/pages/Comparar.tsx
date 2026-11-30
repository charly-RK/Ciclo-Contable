import { useState, useEffect } from "react";
import {
  GitCompare,
  Plus,
  X,
  TrendingUp,
  TrendingDown,
  Minus,
  Building2,
  Loader2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import empresaService, { EmpresaResponse } from "@/services/empresa.service";
import analisisService from "@/services/analisis.service";
import { useToast } from "@/hooks/use-toast";

export default function Compare() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState<EmpresaResponse[]>([]);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [comparisonData, setComparisonData] = useState<any>(null);
  const [year, setYear] = useState<string>(new Date().getFullYear().toString());

  useEffect(() => {
    loadCompanies();
  }, []);

  const loadCompanies = async () => {
    try {
      const res = await empresaService.listarEmpresas();
      setCompanies(res.empresas);
    } catch (error) {
      console.error("Error loading companies", error);
    }
  };

  const addCompany = (id: string) => {
    if (selectedCompanies.length < 2 && !selectedCompanies.includes(id)) {
      setSelectedCompanies([...selectedCompanies, id]);
    }
  };

  const removeCompany = (id: string) => {
    setSelectedCompanies(selectedCompanies.filter((c) => c !== id));
    setComparisonData(null);
  };

  const handleCompare = async () => {
    if (selectedCompanies.length !== 2) return;

    setLoading(true);
    try {
      const res = await analisisService.crearComparativa({
        empresa_1_id: parseInt(selectedCompanies[0]),
        empresa_2_id: parseInt(selectedCompanies[1]),
        anio: parseInt(year)
      });
      setComparisonData(res.resultados);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "No se pudo realizar la comparativa",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getCompanyName = (id: string) => companies.find(c => c.empresa_id.toString() === id)?.nombre || "Empresa";

  const renderComparisonRow = (label: string, key: string, isInverse: boolean = false) => {
    if (!comparisonData) return null;

    const val1 = comparisonData.empresa_1[key] || 0;
    const val2 = comparisonData.empresa_2[key] || 0;
    const diff = comparisonData.diferencias[key] || 0;

    const getIcon = (v1: number, v2: number, inverse: boolean) => {
      if (v1 === v2) return <Minus className="w-4 h-4 text-muted-foreground" />;
      const isBetter = inverse ? v1 < v2 : v1 > v2;
      return isBetter ? <TrendingUp className="w-4 h-4 text-success" /> : <TrendingDown className="w-4 h-4 text-destructive" />;
    };

    return (
      <tr className="border-b border-border/50">
        <td className="py-4 px-4 text-muted-foreground">{label}</td>
        <td className="py-4 px-4 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="font-semibold">{val1.toFixed(2)}</span>
            {getIcon(val1, val2, isInverse)}
          </div>
        </td>
        <td className="py-4 px-4 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="font-semibold">{val2.toFixed(2)}</span>
            {getIcon(val2, val1, isInverse)}
          </div>
        </td>
        <td className={`py-4 px-4 text-center font-bold ${diff > 0 ? 'text-green-600' : 'text-red-600'}`}>
          {diff > 0 ? '+' : ''}{diff.toFixed(2)}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Comparación Financiera</h1>
        <p className="text-muted-foreground mt-1">
          Compara indicadores financieros entre dos empresas
        </p>
      </div>

      {/* Seleccion de Empresas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitCompare className="w-5 h-5" />
            Configuración de Comparativa
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="flex-1 flex flex-wrap gap-4">
              {selectedCompanies.map((id) => (
                <div
                  key={id}
                  className="flex items-center gap-3 px-4 py-2 rounded-lg bg-primary/10 border border-primary/20"
                >
                  <Building2 className="w-4 h-4 text-primary" />
                  <span className="font-medium text-foreground">{getCompanyName(id)}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => removeCompany(id)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              {selectedCompanies.length < 2 && (
                <Select onValueChange={addCompany}>
                  <SelectTrigger className="w-48">
                    <Plus className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Agregar empresa" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies
                      .filter((c) => !selectedCompanies.includes(c.empresa_id.toString()))
                      .map((company) => (
                        <SelectItem key={company.empresa_id} value={company.empresa_id.toString()}>
                          {company.nombre}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="w-32">
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger>
                  <SelectValue placeholder="Año" />
                </SelectTrigger>
                <SelectContent>
                  {[2023, 2024, 2025, 2026].map(y => (
                    <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleCompare} disabled={loading || selectedCompanies.length !== 2}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <GitCompare className="w-4 h-4 mr-2" />}
              Comparar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de Comparación */}
      {comparisonData && (
        <Card>
          <CardHeader>
            <CardTitle>Resultados Comparativos ({year})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-4 px-4 font-semibold text-foreground">Indicador</th>
                    <th className="text-center py-4 px-4 font-semibold text-foreground">{getCompanyName(selectedCompanies[0])}</th>
                    <th className="text-center py-4 px-4 font-semibold text-foreground">{getCompanyName(selectedCompanies[1])}</th>
                    <th className="text-center py-4 px-4 font-semibold text-foreground">Diferencia</th>
                  </tr>
                </thead>
                <tbody>
                  {renderComparisonRow("Liquidez Corriente", "liquidez_corriente")}
                  {renderComparisonRow("Prueba Ácida", "prueba_acida")}
                  {renderComparisonRow("Margen Neto", "margen_neto")}
                  {renderComparisonRow("Nivel de Endeudamiento", "nivel_endeudamiento", true)}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
