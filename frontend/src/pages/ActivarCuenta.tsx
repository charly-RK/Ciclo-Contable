import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Shield, Lock, Eye, EyeOff, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import api from "@/services/api";
import { calculatePasswordStrength } from "@/utils/passwordStrength";
import { Progress } from "@/components/ui/progress";

export default function ActivarCuenta() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const [searchParams] = useSearchParams();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [activarSuccess, setActivarSuccess] = useState(false);
    const [token, setToken] = useState("");
    const [formData, setFormData] = useState({
        password: "",
        confirm_password: "",
    });

    // Calcular fortaleza de contraseña en tiempo real
    const passwordStrength = useMemo(
        () => calculatePasswordStrength(formData.password),
        [formData.password]
    );

    useEffect(() => {
        const tokenParam = searchParams.get("token");
        if (!tokenParam) {
            toast({
                title: "Enlace Inválido",
                description: "El enlace de activación no es válido o está incompleto.",
                variant: "destructive",
            });
            navigate("/login");
        } else {
            setToken(tokenParam);
        }
    }, [searchParams, navigate, toast]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            await api.post('/auth/activar', {
                token,
                ...formData,
            });

            setActivarSuccess(true);
            toast({
                title: "¡Cuenta Activada!",
                description: "Tu cuenta ha sido activada y tu contraseña configurada exitosamente.",
            });

            setTimeout(() => {
                navigate("/login");
            }, 3000);
        } catch (error: any) {
            const errorMsg = error.response?.data?.msg || "Error al activar la cuenta.";
            toast({
                title: "Error de Activación",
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
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-20 left-20 w-64 h-64 border border-white/30 rounded-full" />
                    <div className="absolute top-40 right-20 w-96 h-96 border border-white/20 rounded-full" />
                    <div className="absolute bottom-20 left-40 w-48 h-48 border border-white/25 rounded-full" />
                </div>

                <div className="relative z-10 flex flex-col justify-between p-12 text-white">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm">
                            <Shield className="w-7 h-7" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold">Ciclo Contable</h1>
                            <p className="text-sm text-white/80">Detección de fraude</p>
                        </div>
                    </div>

                    <div className="space-y-8">
                        <div className="space-y-4">
                            <h2 className="text-4xl font-bold leading-tight">
                                Activa
                                <br />
                                Tu Cuenta
                            </h2>
                            <p className="text-lg text-white/80 max-w-md">
                                Bienvenido a nuestro sistema. Crea una contraseña segura para tu cuenta antes de iniciar sesión.
                            </p>
                        </div>
                    </div>

                    <p className="text-sm text-white/60">
                        © 2026 Ciclo Contable. Sistema de Detección de Fraude Financiero.
                    </p>
                </div>
            </div>

            {/* Panel derecho - Formulario */}
            <div className="flex-1 flex flex-col">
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

                <div className="flex-1 flex items-center justify-center p-6">
                    <div className="w-full max-w-md space-y-8 animate-fade-in">
                        {!activarSuccess ? (
                            <>
                                <div className="text-center space-y-2">
                                    <h1 className="text-3xl font-bold text-foreground">
                                        Configura tu contraseña
                                    </h1>
                                    <p className="text-muted-foreground">
                                        Ingresa una nueva contraseña para activar tu cuenta
                                    </p>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    <div className="space-y-2">
                                        <Label htmlFor="password">Nueva contraseña</Label>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                            <Input
                                                id="password"
                                                name="password"
                                                type={showPassword ? "text" : "password"}
                                                placeholder="••••••••"
                                                value={formData.password}
                                                onChange={handleChange}
                                                className="pl-10 pr-10 h-12"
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
                                                className="pl-10 pr-10 h-12"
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
                                                Activando cuenta...
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                Activar Cuenta
                                                <ArrowRight className="w-5 h-5" />
                                            </div>
                                        )}
                                    </Button>
                                </form>
                            </>
                        ) : (
                            <div className="text-center space-y-6">
                                <div className="flex justify-center">
                                    <div className="flex items-center justify-center w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/20">
                                        <CheckCircle2 className="w-10 h-10 text-green-600 dark:text-green-400" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h1 className="text-2xl font-bold text-foreground">
                                        ¡Cuenta Activada!
                                    </h1>
                                    <p className="text-muted-foreground">
                                        Tu contraseña ha sido configurada exitosamente.
                                        Serás redirigido al inicio de sesión...
                                    </p>
                                </div>
                                <Link to="/login">
                                    <Button className="gradient-primary text-white">
                                        Ir al inicio de sesión
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
