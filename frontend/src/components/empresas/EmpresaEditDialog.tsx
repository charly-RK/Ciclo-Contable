import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, Save, UserPlus, Briefcase, Phone, Mail } from "lucide-react";
import empresaService, { EmpresaDetalleResponse } from "@/services/empresa.service";
import { useToast } from "@/hooks/use-toast";
import { PeriodoManager } from "./PeriodoManager";

interface EmpresaEditDialogProps {
    empresaId: number | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

export function EmpresaEditDialog({ empresaId, open, onOpenChange, onSuccess }: EmpresaEditDialogProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [empresa, setEmpresa] = useState<EmpresaDetalleResponse | null>(null);

    // Form States
    const [formData, setFormData] = useState({
        direccion: "",
        telefono: "",
        email_contacto: ""
    });

    useEffect(() => {
        if (open && empresaId) {
            loadData();
        }
    }, [open, empresaId]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [empresaData] = await Promise.all([
                empresaService.obtenerEmpresa(empresaId!)
            ]);
            setEmpresa(empresaData);
            setFormData({
                direccion: empresaData.direccion || "",
                telefono: empresaData.telefono || "",
                email_contacto: empresaData.email_contacto || ""
            });
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudieron cargar los datos", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const handleSaveGeneral = async () => {
        try {
            await empresaService.actualizarEmpresa(empresaId!, {
                ...formData
            });
            toast({ title: "Éxito", description: "Información actualizada correctamente" });
            onSuccess();
        } catch (error) {
            toast({ title: "Error", description: "Error al actualizar", variant: "destructive" });
        }
    };

    if (!empresa) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-primary" />
                        Editar Empresa: {empresa.nombre}
                    </DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="general" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="general">Información General</TabsTrigger>
                        <TabsTrigger value="periodos">Periodos Fiscales</TabsTrigger>
                    </TabsList>

                    <TabsContent value="general" className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>RUC</Label>
                                <Input value={empresa.ruc} disabled className="bg-muted" />
                            </div>
                            <div className="space-y-2">
                                <Label>Razón Social</Label>
                                <Input value={empresa.razon_social || ""} disabled className="bg-muted" />
                            </div>
                            <div className="space-y-2">
                                <Label>Dirección</Label>
                                <Input
                                    value={formData.direccion}
                                    onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Teléfono Principal</Label>
                                <Input
                                    value={formData.telefono}
                                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Email Principal</Label>
                                <Input
                                    value={formData.email_contacto}
                                    onChange={(e) => setFormData({ ...formData, email_contacto: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end pt-4">
                            <Button onClick={handleSaveGeneral}>
                                <Save className="w-4 h-4 mr-2" />
                                Guardar Cambios
                            </Button>
                        </div>
                    </TabsContent>

                    <TabsContent value="periodos" className="space-y-4 py-4">
                        <PeriodoManager empresaId={empresaId!} />
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
