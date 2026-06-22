import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, Shield, Lock, Mail, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import authService from "@/services/auth.service";
import { useAuth } from "@/contexts/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await authService.login({ email, password });
      await login(response.access_token);

      // Obtener información del usuario
      const user = await authService.me();

      toast({
        title: "¡Bienvenido!",
        description: `Hola ${user.nombre} ${user.apellido}`,
        duration: 4000,
      });

      navigate("/dashboard");
      setIsLoading(false);
    } catch (error: any) {
      const errorMsg = error.response?.data?.msg || "Error al iniciar sesión";

      // Mostrar toast de error con duración muy extendida
      toast({
        title: "Error de autenticación",
        description: errorMsg,
        variant: "destructive",
        duration: 5000, // 5 segundos 
      });

      // Esto evita que el formulario se "resetee" visualmente muy rápido
      setTimeout(() => {
        setIsLoading(false);
      }, 2000);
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

        {/* contenido */}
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
                Análisis Financiero
                <br />
                Inteligente
              </h2>
              <p className="text-lg text-white/80 max-w-md">
                Detecta fraudes financieros con tecnología de Machine Learning.
                Protege tu organización con análisis predictivo avanzado.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
                <div className="text-3xl font-bold">...</div>
                <div className="text-sm text-white/70">Precisión en detección</div>
              </div>
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
                <div className="text-3xl font-bold">...</div>
                <div className="text-sm text-white/70">Empresas analizadas</div>
              </div>
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
                <div className="text-3xl font-bold">24/7</div>
                <div className="text-sm text-white/70">Monitoreo continuo</div>
              </div>
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
                <div className="text-3xl font-bold">...</div>
                <div className="text-sm text-white/70">Fraudes prevenidos</div>
              </div>
            </div>
          </div>

          <p className="text-sm text-white/60">
            © 2026 Ciclo Contable. Sistema de Detección de Fraude Financiero.
          </p>
        </div>
      </div>

      {/* Panel derecho - Formulario de inicio de sesión */}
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
              <h1 className="text-3xl font-bold text-foreground">
                Bienvenido de nuevo
              </h1>
              <p className="text-muted-foreground">
                Ingresa tus credenciales para acceder al sistema
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-4">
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

                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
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
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Checkbox id="remember" />
                  <Label
                    htmlFor="remember"
                    className="text-sm font-normal cursor-pointer"
                  >
                    Recordarme
                  </Label>
                </div>
                <Link
                  to="/forgot-password"
                  className="text-sm text-primary hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full h-12 gradient-primary text-white font-semibold shadow-glow hover:opacity-90 transition-opacity"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Iniciando sesión...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    Iniciar Sesión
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
                  ¿Nuevo en Ciclo Contable?
                </span>
              </div>
            </div>

{/* Ocultar para que solo se pueda acceder con usuarios predefinidos */}
           {/*  <div className="text-center">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
              >
                Crear una cuenta nueva
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div> */}

            <p className="text-center text-xs text-muted-foreground">
              Al iniciar sesión, aceptas nuestros{" "}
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
