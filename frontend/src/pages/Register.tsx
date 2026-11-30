import { useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, Shield, Lock, Mail, ArrowRight, User, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import authService from "@/services/auth.service";
import { useAuth } from "@/contexts/AuthContext";
import { calculatePasswordStrength } from "@/utils/passwordStrength";
import { Progress } from "@/components/ui/progress";

export default function Register() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { login } = useAuth();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        nombre: "",
        apellido: "",
        email: "",
        password: "",
        confirm_password: "",
    });

    // Calcular fortaleza de contraseña en tiempo real
    const passwordStrength = useMemo(
        () => calculatePasswordStrength(formData.password),
        [formData.password]
    );

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // Registrar usuario
            await authService.register(formData);

            toast({
                title: "¡Registro exitoso!",
                description: "Tu cuenta ha sido creada. Iniciando sesión...",
            });

            // Auto-login después del registro
            const loginResponse = await authService.login({
                email: formData.email,
                password: formData.password,
            });

            await login(loginResponse.access_token);
            const user = await authService.me();

            toast({
                title: "¡Bienvenido!",
                description: `Hola ${user.nombre} ${user.apellido}`,
                duration: 4000,
            });

            navigate("/dashboard");
        } catch (error: any) {
            const errorMsg = error.response?.data?.msg || "Error al registrar usuario";
            toast({
                title: "Error",
                description: errorMsg,
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Panel izquierdo - Branding */}
            <div className="hidden lg:flex lg:w-1/2 relative gradient-primary overflow-hidden">
                {/* Patrón de fondo */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-20 left-20 w-64 h-64 border border-white/30 rounded-full" />
                    <div className="absolute top-40 right-20 w-96 h-96 border border-white/20 rounded-full" />
                    <div className="absolute bottom-20 left-40 w-48 h-48 border border-white/25 rounded-full" />
                </div>

                {/* Contenido */}
                <div className="relative z-10 flex flex-col justify-between p-12 text-white">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm">
                            <Shield className="w-7 h-7" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold">Ciclo Contable</h1>
                            <p className="text-sm text-white/80">Sistema de Detección de Fraude Financiero</p>
                        </div>
                    </div>

                    <div className="space-y-8">
                        <div className="space-y-4">
                            <h2 className="text-4xl font-bold leading-tight">
                                Únete a la
                                <br />
                                Plataforma
                            </h2>
                            <p className="text-lg text-white/80 max-w-md">
                                Crea tu cuenta y accede a herramientas avanzadas de análisis
                                financiero y detección de fraudes con Machine Learning.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
                                <div className="text-3xl font-bold">99.2%</div>
                                <div className="text-sm text-white/70">Precisión en detección</div>
                            </div>
                            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
                                <div className="text-3xl font-bold">+500</div>
                                <div className="text-sm text-white/70">Empresas analizadas</div>
                            </div>
                            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
                                <div className="text-3xl font-bold">24/7</div>
                                <div className="text-sm text-white/70">Monitoreo continuo</div>
                            </div>
                            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
                                <div className="text-3xl font-bold">$2.5M</div>
                                <div className="text-sm text-white/70">Fraudes prevenidos</div>
                            </div>
                        </div>
                    </div>

                    <p className="text-sm text-white/60">
                        © 2025 Ciclo Contable. Sistema de Detección de Fraude Financiero.
                    </p>
                </div>
            </div>

            {/* Panel derecho - Formulario de registro */}
            <div className="flex-1 flex flex-col">
                {/* Encabezado */}
                <div className="flex items-center justify-between p-6">
                    <div className="lg:hidden flex items-center gap-2">
                        <div className="flex items-center justify-center w-9 h-9 rounded-lg gradient-primary">
                            <Shield className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-semibold text-foreground">Ciclo Contable</span>
                    </div>
                    <div className="ml-auto">
                        <ThemeToggle />
                    </div>
                </div>

                {/* Contenedor del formulario */}
                <div className="flex-1 flex items-center justify-center p-6">
                    <div className="w-full max-w-md space-y-8 animate-fade-in">
                        <div className="text-center space-y-2">
                            <div className="flex justify-center mb-4">
                                <div className="flex items-center justify-center w-16 h-16 rounded-2xl gradient-primary shadow-glow">
                                    <UserPlus className="w-8 h-8 text-white" />
                                </div>
                            </div>
                            <h1 className="text-3xl font-bold text-foreground">
                                Crear cuenta
                            </h1>
                            <p className="text-muted-foreground">
                                Completa el formulario para registrarte en el sistema
                            </p>
                        </div>

                        <form onSubmit={handleRegister} className="space-y-5">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="nombre">Nombre</Label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                        <Input
                                            id="nombre"
                                            name="nombre"
                                            type="text"
                                            placeholder="Juan"
                                            value={formData.nombre}
                                            onChange={handleChange}
                                            className="pl-10 h-11"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="apellido">Apellido</Label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                        <Input
                                            id="apellido"
                                            name="apellido"
                                            type="text"
                                            placeholder="Pérez"
                                            value={formData.apellido}
                                            onChange={handleChange}
                                            className="pl-10 h-11"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email">Correo electrónico</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                        id="email"
                                        name="email"
                                        type="email"
                                        placeholder="correo@empresa.com"
                                        value={formData.email}
                                        onChange={handleChange}
                                        className="pl-10 h-11"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password">Contraseña</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        placeholder="••••••••"
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="pl-10 pr-10 h-11"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="w-5 h-5" />
                                        ) : (
                                            <Eye className="w-5 h-5" />
                                        )}
                                    </button>
                                </div>

                                {/* Indicador de Fortaleza de Contraseña */}
                                {formData.password && (
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-medium">Fortaleza:</span>
                                            <span className={`text-xs font-semibold ${passwordStrength.color}`}>
                                                {passwordStrength.label}
                                            </span>
                                        </div>
                                        <Progress
                                            value={passwordStrength.percentage}
                                            className={`h-2 ${passwordStrength.percentage <= 20
                                                    ? '[&>div]:bg-red-600'
                                                    : passwordStrength.percentage <= 40
                                                        ? '[&>div]:bg-orange-600'
                                                        : passwordStrength.percentage <= 60
                                                            ? '[&>div]:bg-yellow-600'
                                                            : '[&>div]:bg-green-600'
                                                }`}
                                        />
                                        <div className="space-y-1">
                                            {passwordStrength.feedback.map((msg, idx) => (
                                                <p
                                                    key={idx}
                                                    className={`text-xs ${msg.startsWith('✓')
                                                            ? 'text-green-600 dark:text-green-400'
                                                            : 'text-muted-foreground'
                                                        }`}
                                                >
                                                    {msg}
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {!formData.password && (
                                    <p className="text-xs text-muted-foreground">
                                        Mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="confirm_password">Confirmar contraseña</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                        id="confirm_password"
                                        name="confirm_password"
                                        type={showConfirmPassword ? "text" : "password"}
                                        placeholder="••••••••"
                                        value={formData.confirm_password}
                                        onChange={handleChange}
                                        className="pl-10 pr-10 h-11"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff className="w-5 h-5" />
                                        ) : (
                                            <Eye className="w-5 h-5" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-12 gradient-primary text-white font-semibold shadow-glow hover:opacity-90 transition-opacity"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Creando cuenta...
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        Crear cuenta
                                        <ArrowRight className="w-5 h-5" />
                                    </div>
                                )}
                            </Button>
                        </form>

                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-border" />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-4 bg-background text-muted-foreground">
                                    ¿Ya tienes una cuenta?
                                </span>
                            </div>
                        </div>

                        <div className="text-center">
                            <Link
                                to="/login"
                                className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
                            >
                                Iniciar sesión
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>

                        <p className="text-center text-xs text-muted-foreground">
                            Al crear una cuenta, aceptas nuestros{" "}
                            <Link to="/terms" className="text-primary hover:underline">
                                Términos de Servicio
                            </Link>{" "}
                            y{" "}
                            <Link to="/privacy" className="text-primary hover:underline">
                                Política de Privacidad
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
