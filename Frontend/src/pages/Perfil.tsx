import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    User,
    Mail,
    Shield,
    Calendar as CalendarIcon,
    Activity,
    FileText,
    AlertTriangle,
    CheckCircle,
    Clock,
    Eye,
    ChevronLeft,
    ChevronRight,
    Zap,
    Upload,
    Download,
    History,
    Loader2
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import extraService from "@/services/extra.service";
import { useToast } from "@/hooks/use-toast";
import { ROLE_DISPLAY } from "@/config/roles";

const ICON_MAP: Record<string, any> = {
    CheckCircle,
    AlertTriangle,
    FileText,
    Upload,
    Eye,
    Download,
    Clock
};

export default function Profile() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [loading, setLoading] = useState(true);
    const [profileData, setProfileData] = useState<any>(null);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                const data = await extraService.getPerfilCompleto();
                setProfileData(data);
            } catch (error) {
                console.error(error);
                toast({
                    title: "Error",
                    description: "No se pudo cargar la información del perfil.",
                    variant: "destructive"
                });
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [toast]);

    if (loading || !profileData) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    const { cuenta, estadisticas, actividades } = profileData;

    const stats = [
        {
            label: "Análisis Completados",
            value: estadisticas.analisis_completados,
            icon: CheckCircle,
            color: "text-green-600",
        },
        {
            label: "Alertas Generadas",
            value: estadisticas.alertas_generadas,
            icon: AlertTriangle,
            color: "text-orange-600",
        },
        {
            label: "Reportes Creados",
            value: estadisticas.reportes_creados,
            icon: FileText,
            color: "text-blue-600",
        },
    ];

    // Obtener actividades del día seleccionado
    const dateKey = format(selectedDate, "yyyy-MM-dd");
    const todayActivities = actividades[dateKey] || [];

    // Funciones para navegar entre días
    const goToPreviousDay = () => {
        const newDate = new Date(selectedDate);
        newDate.setDate(newDate.getDate() - 1);
        setSelectedDate(newDate);
    };

    const goToNextDay = () => {
        const newDate = new Date(selectedDate);
        newDate.setDate(newDate.getDate() + 1);
        setSelectedDate(newDate);
    };

    const isToday = format(selectedDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");

    const renderIcon = (iconName: string) => {
        const IconComponent = ICON_MAP[iconName] || Activity;
        return <IconComponent className="w-3.5 h-3.5 text-white" />;
    };

    const formatMemberSince = (isoString: string) => {
        try {
            return format(parseISO(isoString), "MMMM yyyy", { locale: es });
        } catch {
            return "Desconocido";
        }
    };

    const formatLastAccess = (isoString: string | null) => {
        if (!isoString) return "Nunca";
        try {
            return format(parseISO(isoString), "dd MMM yyyy, HH:mm", { locale: es });
        } catch {
            return "Fecha inválida";
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Encabezado */}
            <div>
                <h1 className="text-3xl font-bold text-foreground">Mi Perfil</h1>
                <p className="text-muted-foreground mt-1">
                    Información personal y actividad reciente
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Información del Usuario */}
                <div className="lg:col-span-1">
                    <Card>
                        <CardHeader className="text-center">
                            <div className="flex justify-center mb-4">
                                <div className="flex items-center justify-center w-24 h-24 rounded-full bg-primary/10">
                                    <User className="w-12 h-12 text-primary" />
                                </div>
                            </div>
                            <CardTitle className="text-2xl capitalize">
                                {cuenta.nombre} {cuenta.apellido}
                            </CardTitle>
                            <div className="flex justify-center mt-2">
                                <Badge variant="secondary">
                                    <Shield className="w-3 h-3 mr-1" />
                                    {ROLE_DISPLAY[cuenta.rol] || cuenta.rol}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Separator />

                            <div className="space-y-3">
                                <div className="flex items-center gap-3 text-sm">
                                    <Mail className="w-4 h-4 text-muted-foreground" />
                                    <span className="text-muted-foreground">Email:</span>
                                </div>
                                <p className="text-sm font-medium pl-7 truncate" title={cuenta.email}>
                                    {cuenta.email}
                                </p>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center gap-3 text-sm">
                                    <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                                    <span className="text-muted-foreground">Miembro desde:</span>
                                </div>
                                <p className="text-sm font-medium pl-7 capitalize">
                                    {formatMemberSince(cuenta.creado_en)}
                                </p>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center gap-3 text-sm">
                                    <Zap className="w-4 h-4 text-muted-foreground" />
                                    <span className="text-muted-foreground">Estado:</span>
                                </div>
                                <p className="text-sm font-medium pl-7">
                                    {cuenta.activo ? (
                                        <Badge variant="outline" className="text-green-600 border-green-600">
                                            <Zap className="w-3 h-3 mr-1" /> Activo
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="text-red-600 border-red-600">
                                            Inactivo
                                        </Badge>
                                    )}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Estadísticas */}
                    <Card className="mt-6">
                        <CardHeader>
                            <CardTitle className="text-lg">Estadísticas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {stats.map((stat, index) => (
                                <div key={index} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <stat.icon className={`w-5 h-5 ${stat.color}`} />
                                        <span className="text-sm text-muted-foreground">{stat.label}</span>
                                    </div>
                                    <span className="text-lg font-bold">{stat.value}</span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* Historial de Actividad - Timeline */}
                <div className="lg:col-span-2">
                    <Card className="h-full flex flex-col">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <History className="w-5 h-5 text-primary" />
                                Historial de Actividad
                            </CardTitle>
                            <CardDescription>
                                Línea de tiempo de tus acciones
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 flex flex-col min-h-0">
                            {/* Selector de Fecha */}
                            <div className="flex items-center justify-between mb-6 p-4 bg-muted/50 rounded-lg shrink-0">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={goToPreviousDay}
                                    className="h-9 w-9"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>

                                <div className="flex items-center gap-3">
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button
                                                variant="outline"
                                                className="gap-2 font-semibold capitalize"
                                            >
                                                <CalendarIcon className="h-4 w-4" />
                                                {format(selectedDate, "EEEE, d 'de' MMMM yyyy", { locale: es })}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="center">
                                            <Calendar
                                                mode="single"
                                                selected={selectedDate}
                                                onSelect={(date) => date && setSelectedDate(date)}
                                                initialFocus
                                                locale={es}
                                            />
                                        </PopoverContent>
                                    </Popover>

                                    {!isToday && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setSelectedDate(new Date())}
                                            className="text-xs"
                                        >
                                            Hoy
                                        </Button>
                                    )}
                                </div>

                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={goToNextDay}
                                    className="h-9 w-9"
                                    disabled={isToday}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>

                            {/* Timeline de actividades del día seleccionado */}
                            <div className="flex-1 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
                                {todayActivities.length > 0 ? (
                                    <div className="relative pl-8 space-y-6 pb-4">
                                        {/* Línea vertical */}
                                        <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-border" />

                                        {todayActivities.map((activity: any) => (
                                            <div key={activity.id} className="relative">
                                                {/* Punto en la línea de tiempo */}
                                                <div className={`absolute -left-[1.6rem] top-2 w-6 h-6 rounded-full ${activity.bgColor} flex items-center justify-center shadow-lg`}>
                                                    {renderIcon(activity.icon_name)}
                                                </div>

                                                {/* Contenido de la actividad */}
                                                <div className="bg-muted/50 rounded-lg p-4 hover:bg-muted transition-colors">
                                                    <div className="flex items-start justify-between gap-2 mb-2">
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <h4 className="font-semibold text-foreground">
                                                                    {activity.title}
                                                                </h4>
                                                                <Badge variant="outline" className="text-xs">
                                                                    {activity.time_str}
                                                                </Badge>
                                                            </div>
                                                            <p className="text-sm text-muted-foreground">
                                                                {activity.description}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-12">
                                        <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                                        <p className="text-muted-foreground">
                                            No hay actividades registradas para este día
                                        </p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Información Adicional */}
                    <Card className="mt-6">
                        <CardHeader>
                            <CardTitle className="text-lg">Información de la Cuenta</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <p className="text-sm text-muted-foreground">ID de Usuario</p>
                                <p className="text-sm font-mono font-medium">
                                    USR-{(cuenta.email || "user").substring(0, 5).toUpperCase()}
                                </p>
                            </div>
                            <div className="space-y-2">
                                <p className="text-sm text-muted-foreground">Último acceso</p>
                                <p className="text-sm font-medium capitalize">{formatLastAccess(cuenta.ultimo_acceso)}</p>
                            </div>
                            <div className="space-y-2">
                                <p className="text-sm text-muted-foreground">Sesiones activas</p>
                                <p className="text-sm font-medium">{cuenta.sesiones_activas} {cuenta.sesiones_activas === 1 ? 'dispositivo' : 'dispositivos'}</p>
                            </div>
                            <div className="space-y-2">
                                <p className="text-sm text-muted-foreground">Autenticación 2FA</p>
                                <Badge variant="outline" className="text-orange-600 border-orange-600">
                                    No configurado
                                </Badge>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
