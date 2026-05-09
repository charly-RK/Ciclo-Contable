import { Outlet } from "react-router-dom";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { SidebarProvider, useSidebar } from "./SidebarContext";
import { cn } from "@/lib/utils";

function AppLayoutContent() {
  const { collapsed } = useSidebar();

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar />
      <div
        className={cn(
          "flex flex-col flex-1 overflow-hidden transition-all duration-300",
          // Mobile: sin margen (sidebar es overlay)
          "ml-0",
          // Desktop: margen según estado del sidebar
          collapsed ? "md:ml-16" : "md:ml-64"
        )}
      >
        <AppHeader />
        <main className="flex-1 overflow-auto p-4 md:p-6">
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
