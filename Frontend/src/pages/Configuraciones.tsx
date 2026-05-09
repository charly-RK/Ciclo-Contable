import { useState } from "react";
import {
  Settings as SettingsIcon,
  Save,
  AlertTriangle,
  Sliders,
  Bell,
  Shield,
  Database,
  Mail,
  Globe,
  Palette,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

export default function Settings() {
  const { toast } = useToast();
  const [fraudThreshold, setFraudThreshold] = useState([70]);
  const [alertThreshold, setAlertThreshold] = useState([50]);

  const handleSave = () => {
    toast({
      title: "Configuración guardada",
      description: "Los cambios han sido aplicados correctamente",
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Configuración</h1>
          <p className="text-muted-foreground mt-1">
            Administra los parámetros y preferencias del sistema
          </p>
        </div>
        <Button className="gradient-primary text-white" onClick={handleSave}>
          <Save className="w-4 h-4 mr-2" />
          Guardar Cambios
        </Button>
      </div>

      <Tabs defaultValue="detection" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="detection">Detección</TabsTrigger>
          <TabsTrigger value="notifications">Notificaciones</TabsTrigger>
          <TabsTrigger value="security">Seguridad</TabsTrigger>
          <TabsTrigger value="appearance">Apariencia</TabsTrigger>
        </TabsList>

        {/* Configuración de Detección */}
        <TabsContent value="detection" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="w-5 h-5" />
                Parámetros de Detección
              </CardTitle>
              <CardDescription>
                Configura los umbrales para la detección de fraude
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Umbral de Fraude</Label>
                    <p className="text-sm text-muted-foreground">
                      Nivel de riesgo mínimo para clasificar como fraude potencial
                    </p>
                  </div>
                  <span className="text-2xl font-bold text-primary">
                    {fraudThreshold[0]}%
                  </span>
                </div>
                <Slider
                  value={fraudThreshold}
                  onValueChange={setFraudThreshold}
                  max={100}
                  step={5}
                  className="[&>span:first-child]:bg-destructive"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Bajo (más alertas)</span>
                  <span>Alto (menos alertas)</span>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Umbral de Alerta</Label>
                    <p className="text-sm text-muted-foreground">
                      Nivel para generar alertas de revisión
                    </p>
                  </div>
                  <span className="text-2xl font-bold text-warning">
                    {alertThreshold[0]}%
                  </span>
                </div>
                <Slider
                  value={alertThreshold}
                  onValueChange={setAlertThreshold}
                  max={100}
                  step={5}
                  className="[&>span:first-child]:bg-warning"
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="text-base">Indicadores Habilitados</Label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    "Ratio de Liquidez",
                    "Ratio de Solvencia",
                    "Margen Operativo",
                    "Rotación de Activos",
                    "Endeudamiento",
                    "Flujo de Caja",
                    "Capital de Trabajo",
                    "ROE / ROA",
                  ].map((indicator) => (
                    <div
                      key={indicator}
                      className="flex items-center justify-between p-3 rounded-lg border border-border"
                    >
                      <span className="text-sm">{indicator}</span>
                      <Switch defaultChecked />
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notificaciones */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Preferencias de Notificación
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { label: "Alertas de fraude críticas", desc: "Notificaciones inmediatas para alertas de alto riesgo" },
                { label: "Análisis completados", desc: "Cuando un análisis termina de procesarse" },
                { label: "Nuevos reportes", desc: "Cuando se genera un nuevo reporte" },
                { label: "Actualizaciones del sistema", desc: "Cambios y mejoras en la plataforma" },
                { label: "Resumen diario", desc: "Resumen de actividad al final del día" },
              ].map((notif) => (
                <div
                  key={notif.label}
                  className="flex items-center justify-between p-4 rounded-lg border border-border"
                >
                  <div>
                    <p className="font-medium text-foreground">{notif.label}</p>
                    <p className="text-sm text-muted-foreground">{notif.desc}</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              ))}

              <Separator />

              <div className="space-y-4">
                <Label className="text-base">Canales de Notificación</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-4 rounded-lg border border-border">
                    <Mail className="w-5 h-5 text-primary" />
                    <div className="flex-1">
                      <p className="font-medium">Email</p>
                      <p className="text-sm text-muted-foreground">juan@empresa.com</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center gap-3 p-4 rounded-lg border border-border">
                    <Bell className="w-5 h-5 text-primary" />
                    <div className="flex-1">
                      <p className="font-medium">Push</p>
                      <p className="text-sm text-muted-foreground">Navegador</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Seguridad */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Configuración de Seguridad
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                  <div>
                    <p className="font-medium text-foreground">
                      Autenticación de dos factores
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Requiere código adicional al iniciar sesión
                    </p>
                  </div>
                  <Switch />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                  <div>
                    <p className="font-medium text-foreground">
                      Cierre de sesión automático
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Cerrar sesión después de inactividad
                    </p>
                  </div>
                  <Select defaultValue="30">
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutos</SelectItem>
                      <SelectItem value="30">30 minutos</SelectItem>
                      <SelectItem value="60">1 hora</SelectItem>
                      <SelectItem value="never">Nunca</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                  <div>
                    <p className="font-medium text-foreground">
                      Registro de actividades
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Guardar historial de acciones detallado
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>

              <Separator />

              
            </CardContent>
          </Card>
        </TabsContent>

        

        {/* Apariencia */}
        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5" />
                Apariencia
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label className="text-base">Tema</Label>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg border-2 border-primary bg-muted/50 cursor-pointer">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-4 h-4 rounded-full bg-background border" />
                      <span className="font-medium">Claro</span>
                    </div>
                    <div className="h-12 rounded bg-background border" />
                  </div>
                  <div className="p-4 rounded-lg border border-border hover:border-primary cursor-pointer">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-4 h-4 rounded-full bg-slate-900" />
                      <span className="font-medium">Oscuro</span>
                    </div>
                    <div className="h-12 rounded bg-slate-900" />
                  </div>
                  <div className="p-4 rounded-lg border border-border hover:border-primary cursor-pointer">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-4 h-4 rounded-full bg-gradient-to-r from-background to-slate-900" />
                      <span className="font-medium">Sistema</span>
                    </div>
                    <div className="h-12 rounded bg-gradient-to-r from-background to-slate-900" />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="text-base">Idioma</Label>
                <Select defaultValue="es">
                  <SelectTrigger className="max-w-xs">
                    <Globe className="w-4 h-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="es">Español</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="pt">Português</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
