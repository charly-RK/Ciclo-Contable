import { useState } from "react";
import { Link } from "react-router-dom";
import { Shield, Mail, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import authService from "@/services/auth.service";

export default function ForgotPassword() {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [email, setEmail] = useState("");
    const [emailSent, setEmailSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            await authService.recuperarPassword({ email });
            setEmailSent(true);
            toast({
                title: "Correo enviado",
                description: "Revisa tu bandeja de entrada para restablecer tu contraseña",
            });
        } catch (error: any) {
            const errorMsg = error.response?.data?.msg || "Error al enviar el correo";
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
                                Recupera tu
                                <br />
                                Acceso
                            </h2>
                            <p className="text-lg text-white/80 max-w-md">
                                Te enviaremos un enlace seguro para restablecer tu contraseña
                                y recuperar el acceso a tu cuenta.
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
                        {!emailSent ? (
                            <>
                                <div className="text-center space-y-2">
                                    <h1 className="text-3xl font-bold text-foreground">
                                        ¿Olvidaste tu contraseña?
                                    </h1>
                                    <p className="text-muted-foreground">
                                        Ingresa tu correo electrónico y te enviaremos un enlace para
                                        restablecer tu contraseña
                                    </p>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="email">Correo electrónico</Label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                            <Input
                                                id="email"
                                                type="email"
                                                placeholder="correo@empresa.com"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="pl-10 h-12"
                                                required
                                            />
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
                                                Enviando...
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                Enviar enlace de recuperación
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
                                        <Mail className="w-10 h-10 text-green-600 dark:text-green-400" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h1 className="text-2xl font-bold text-foreground">
                                        Revisa tu correo
                                    </h1>
                                    <p className="text-muted-foreground">
                                        Te hemos enviado un enlace de recuperación a{" "}
                                        <span className="font-semibold text-foreground">{email}</span>
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        El enlace expirará en 1 hora
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="text-center">
                            <Link
                                to="/login"
                                className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                Volver al inicio de sesión
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
