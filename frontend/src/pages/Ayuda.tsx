import { useState } from "react";
import {
  HelpCircle,
  Book,
  MessageCircle,
  Search,
  ChevronRight,
  Mail,
  Phone,
  Shield,
  FileSearch,
  Activity,
  X
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { ROLES } from "@/config/roles";

const faqs = [
  {
    question: "¿Cómo funciona el modelo de detección de fraude?",
    answer:
      "Nuestro modelo utiliza algoritmos de Machine Learning enfocados en 4 indicadores clave: Liquidez Corriente, Prueba Ácida, Nivel de Endeudamiento y Margen Neto. Fue entrenado específicamente para detectar anomalías y patrones inusuales en estos ratios que podrían indicar riesgo de fraude financiero.",
  },
  {
    question: "¿Qué formatos de archivo son compatibles para el análisis?",
    answer:
      "El sistema acepta archivos Excel (.xlsx, .xls) y CSV. Los archivos deben contener estados financieros estructurados con las columnas requeridas: Balance General, Estado de Resultados y Flujo de Caja.",
  },
  {
    question: "¿Cómo se calcula el nivel de riesgo en las alertas?",
    answer:
      "El nivel de riesgo se calcula analizando múltiples indicadores financieros y comparándolos con patrones históricos. Se consideran factores clave como variaciones inusuales en ingresos, ratios de liquidez anormales y nivel de endeudamiento.",
  },
  {
    question: "¿Cómo exporto los reportes generados?",
    answer:
      "Los reportes pueden exportarse en formato PDF o Excel desde la sección de Reportes. Selecciona el reporte de la empresa o análisis deseado y haz clic en el botón de descarga. Los reportes incluyen gráficos y el detalle del riesgo encontrado.",
  },
  {
    question: "¿Qué significan los diferentes niveles de alerta?",
    answer:
      "Las alertas se clasifican por su probabilidad de fraude: Riesgo Alto (probabilidad mayor al 70%) que requiere atención y revisión profunda inmediata; Riesgo Medio (probabilidad entre 30% y 70%) para revisión preventiva; y Riesgo Bajo (menor a 30%).",
  },
];

const guideContent: Record<string, { title: string; content: React.ReactNode }> = {
  "uso_general": {
    title: "Cómo usar el sistema general",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>El sistema Ciclo Contable está diseñado para facilitar la detección de anomalías financieras. El flujo principal es el siguiente:</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li><strong>Registro de Empresas:</strong> Ve a la sección "Empresas" para registrar los datos de la entidad a analizar.</li>
          <li><strong>Carga de Documentos:</strong> En "Cargar Estados", sube el archivo Excel o CSV con los estados financieros.</li>
          <li><strong>Análisis:</strong> El sistema procesará el documento automáticamente con Machine Learning.</li>
          <li><strong>Revisión:</strong> Dirígete a "Análisis" o "Dashboard" para ver los resultados y alertas generadas.</li>
        </ol>
      </div>
    )
  },
  "dashboard": {
    title: "Entendiendo el Dashboard",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>El Dashboard es el panel principal de control. Aquí encontrarás:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Métricas Generales:</strong> Resumen de las cargas totales y los niveles de riesgo detectados en todo el sistema.</li>
          <li><strong>Distribución de Riesgo:</strong> Gráficos visuales que te muestran rápidamente qué porcentaje de los documentos analizados presentan riesgo alto, medio o bajo.</li>
          <li><strong>Actividad Reciente:</strong> Un listado rápido de las últimas cargas y análisis realizados por los usuarios.</li>
        </ul>
      </div>
    )
  },
  "perfil": {
    title: "Configurar mi perfil y notificaciones",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>En la sección "Mi Perfil" (accesible desde el menú lateral o el icono de usuario superior derecho), puedes ver tu información:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Revisar tu historial de actividad detallado (inicios de sesión, análisis ejecutados).</li>
          <li>Verificar tus estadísticas (cuántos análisis has completado).</li>
          <li>Para las <strong>Notificaciones</strong>, haz clic en el icono de la campana en la barra superior. Si eres Gerente, recibirás notificaciones en tiempo real cuando un análisis detecte un Riesgo Alto de fraude (&gt;70%).</li>
        </ul>
      </div>
    )
  },
  "analisis_estados": {
    title: "Cómo hago un análisis de estados financieros",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>El sistema realiza dos tipos de análisis financieros tradicionales automáticamente cuando seleccionas un documento en la página de Análisis:</p>
        <div className="bg-muted p-4 rounded-md">
          <h5 className="font-semibold text-foreground mb-2">Análisis Horizontal (Variación temporal)</h5>
          <p>Compara el rendimiento de las cuentas contables a lo largo del tiempo. Te permite ver si los ingresos aumentaron o disminuyeron respecto al año anterior, identificando tendencias a largo plazo.</p>
        </div>
        <div className="bg-muted p-4 rounded-md mt-2">
          <h5 className="font-semibold text-foreground mb-2">Análisis Vertical (Estructura porcentual)</h5>
          <p>Muestra el peso de cada cuenta respecto a un total (ej. qué porcentaje representan los gastos frente al total de ingresos). Es crucial para ver si la empresa mantiene su estructura de costos.</p>
        </div>
        <p>Para verlos, simplemente haz clic en el botón de <strong>Detalles</strong> de cualquier análisis completado.</p>
      </div>
    )
  },
  "interpretar_ml": {
    title: "Cómo interpretar los resultados del modelo",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>El modelo de Machine Learning evalúa 4 ratios financieros fundamentales y devuelve un porcentaje de "Probabilidad de Fraude".</p>
        <ul className="list-disc pl-5 space-y-3">
          <li>
            <span className="text-red-500 font-semibold">Riesgo Crítico / Alto (Rojo):</span> Probabilidad mayor al 70%. Indica que los 4 ratios analizados tienen un comportamiento altamente inusual que coincide con patrones históricos de empresas fraudulentas. Requiere auditoría inmediata.
          </li>
          <li>
            <span className="text-orange-500 font-semibold">Riesgo Medio (Naranja):</span> Probabilidad entre 30% y 70%. Algunos ratios muestran anomalías leves. Se sugiere revisión preventiva.
          </li>
          <li>
            <span className="text-green-500 font-semibold">Riesgo Bajo (Verde):</span> Probabilidad menor al 30%. Los ratios financieros de la empresa están dentro de los márgenes esperados de normalidad.
          </li>
        </ul>
      </div>
    )
  },
  "generar_reporte": {
    title: "Cómo genero el reporte final (PDF)",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>Los reportes son documentos formales que consolidan el resultado del análisis y son vitales para auditoría:</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Ve a la sección <strong>Reportes</strong> en el menú lateral.</li>
          <li>Haz clic en <strong>Crear Reporte</strong>.</li>
          <li>Selecciona la empresa y el análisis que deseas documentar.</li>
          <li>Elige el formato (PDF recomendado para firma).</li>
          <li>El sistema generará un documento detallado con gráficas de riesgo y el historial del análisis, listo para descargar o imprimir.</li>
        </ol>
      </div>
    )
  },
  "admin_usuarios": {
    title: "Gestión de usuarios y roles",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>Como Administrador, tienes el control de quién accede al sistema:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Crear Usuarios:</strong> Puedes crear cuentas nuevas asignando un Rol específico (Auditor, Gerente, Analista, Contadora).</li>
          <li><strong>Permisos:</strong> Cada rol tiene acceso a pantallas específicas. Por ejemplo, los Gerentes pueden ver Historial y Análisis, pero solo el Admin puede gestionar usuarios.</li>
          <li><strong>Bloqueo/Edición:</strong> Puedes desactivar cuentas temporalmente o cambiar contraseñas desde la tabla de acciones en la pestaña "Usuarios".</li>
        </ul>
      </div>
    )
  },
  "admin_auditoria": {
    title: "Auditoría del sistema (Bitácora)",
    content: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>El sistema cuenta con un registro inmutable de acciones (Audit Log):</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Rastrea inicios de sesión (quién entró y a qué hora).</li>
          <li>Registra cuándo se generaron alertas críticas de fraude.</li>
          <li>Rastrea quién solicitó o descargó reportes financieros.</li>
          <li>Esta bitácora es clave para el control interno y no puede ser modificada por ningún usuario, ni siquiera por el Administrador.</li>
        </ul>
      </div>
    )
  }
};

export default function Help() {
  const { user } = useAuth();
  const isAdmin = user?.rol === ROLES.ADMINISTRADOR;
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);

  // Filtrado de FAQs
  const filteredFaqs = faqs.filter(faq => 
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedGuide = selectedGuideId ? guideContent[selectedGuideId] : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Centro de Ayuda</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Encuentra respuestas y guías paso a paso para dominar el sistema
        </p>
      </div>

      {/* Busqueda */}
      <Card>
        <CardContent className="p-4 md:p-6">
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-muted-foreground" />
            <Input
              placeholder="Buscar en preguntas frecuentes..."
              className="pl-10 md:pl-12 h-10 md:h-12 text-base md:text-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Preguntas Frecuentes */}
        <Card className="lg:col-span-2 flex flex-col h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5" />
              Preguntas Frecuentes
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            {filteredFaqs.length > 0 ? (
              <Accordion type="single" collapsible className="w-full">
                {filteredFaqs.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`}>
                    <AccordionTrigger className="text-left font-medium">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Search className="w-12 h-12 text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium text-foreground">No se encontraron resultados</p>
                <p className="text-sm text-muted-foreground">Intenta con otras palabras clave.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Guides */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Book className="w-5 h-5" />
              Guías de Uso
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <Activity className="w-4 h-4 text-primary" />
                Conceptos Básicos
              </h4>
              <ul className="space-y-2">
                <li>
                  <button onClick={() => setSelectedGuideId("uso_general")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors w-full text-left">
                    <ChevronRight className="w-4 h-4 shrink-0" /> Cómo usar el sistema general
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedGuideId("dashboard")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors w-full text-left">
                    <ChevronRight className="w-4 h-4 shrink-0" /> Entendiendo el Dashboard
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedGuideId("perfil")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors w-full text-left">
                    <ChevronRight className="w-4 h-4 shrink-0" /> Configurar mi perfil y notificaciones
                  </button>
                </li>
              </ul>
            </div>

            <Separator />

            <div>
              <h4 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <FileSearch className="w-4 h-4 text-primary" />
                Análisis y Reportes
              </h4>
              <ul className="space-y-2">
                <li>
                  <button onClick={() => setSelectedGuideId("analisis_estados")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors w-full text-left">
                    <ChevronRight className="w-4 h-4 shrink-0" /> Cómo hago un análisis de estados financieros
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedGuideId("interpretar_ml")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors w-full text-left">
                    <ChevronRight className="w-4 h-4 shrink-0" /> Cómo interpretar los resultados del modelo
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedGuideId("generar_reporte")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors w-full text-left">
                    <ChevronRight className="w-4 h-4 shrink-0" /> Cómo genero el reporte final (PDF)
                  </button>
                </li>
              </ul>
            </div>

            {isAdmin && (
              <>
                <Separator />
                <div>
                  <h4 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                    <Shield className="w-4 h-4 text-primary" />
                    Administración
                  </h4>
                  <ul className="space-y-2">
                    <li>
                      <button onClick={() => setSelectedGuideId("admin_usuarios")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors w-full text-left">
                        <ChevronRight className="w-4 h-4 shrink-0" /> Gestión de usuarios y roles
                      </button>
                    </li>
                    <li>
                      <button onClick={() => setSelectedGuideId("admin_auditoria")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors w-full text-left">
                        <ChevronRight className="w-4 h-4 shrink-0" /> Auditoría del sistema (Bitácora)
                      </button>
                    </li>
                  </ul>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Contactar Soporte */}
      <Card>
        <CardContent className="p-4 md:p-6">
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-4 md:gap-6 text-center md:text-left">
            <div className="flex flex-col md:flex-row items-center gap-3 md:gap-4">
              <div className="p-3 md:p-4 rounded-full bg-primary/10 flex-shrink-0">
                <MessageCircle className="w-6 h-6 md:w-8 md:h-8 text-primary" />
              </div>
              <div>
                <h3 className="text-lg md:text-xl font-semibold text-foreground">
                  ¿Necesitas más ayuda?
                </h3>
                <p className="text-xs md:text-sm text-muted-foreground mt-1">
                  Nuestro equipo de soporte especializado está disponible para asistirte en cualquier momento.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2 md:gap-4 w-full md:w-auto">
              <Button variant="outline" className="w-full sm:w-auto text-xs md:text-sm h-9 md:h-10 cursor-default">
                <Mail className="w-3.5 h-3.5 md:w-4 md:h-4 mr-2" />
                soporte.auditoriacc@gmail.com
              </Button>
              <Button className="gradient-primary text-white w-full sm:w-auto text-xs md:text-sm h-9 md:h-10 hover:opacity-90">
                <Phone className="w-3.5 h-3.5 md:w-4 md:h-4 mr-2" />
                Contactar Soporte
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal de Guía */}
      <Dialog open={!!selectedGuideId} onOpenChange={(open) => !open && setSelectedGuideId(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2">
              <Book className="w-5 h-5 text-primary" />
              {selectedGuide?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {selectedGuide?.content}
          </div>
          <div className="flex justify-end mt-4">
            <Button variant="outline" onClick={() => setSelectedGuideId(null)}>
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
