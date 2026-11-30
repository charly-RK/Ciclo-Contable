import { useEffect, useRef } from "react";
import { useLocation, Outlet } from "react-router-dom";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { SidebarProvider, useSidebar } from "./SidebarContext";
import { cn } from "@/lib/utils";

function AppLayoutContent() {
  const { collapsed } = useSidebar();
  const location = useLocation();
  const mainRef = useRef<HTMLDivElement>(null);

  // Restablecer scroll del contenedor principal al cambiar de página
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [location.pathname]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar />
      <div
        className={cn(
          "flex flex-col flex-1 h-screen overflow-hidden transition-all duration-300",
          // Mobile: sin margen (sidebar es overlay)
          "ml-0",
          // Desktop: margen según estado del sidebar
          collapsed ? "md:ml-16" : "md:ml-64"
        )}
      >
        <AppHeader />
        <main ref={mainRef} className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AppLayout() {
  return (
    <SidebarProvider>
      <AppLayoutContent />
    </SidebarProvider>
  );
}
