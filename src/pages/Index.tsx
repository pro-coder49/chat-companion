import { useState } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import Dashboard from "@/pages/Dashboard";
import ColdOutreach from "@/components/dashboard/ColdOutreach";
import CrmSettings from "@/components/dashboard/CrmSettings";

const Index = () => {
  const [activeView, setActiveView] = useState<"inbox" | "outreach" | "settings">("inbox");

  return (
    <SidebarProvider>
      <div className="h-screen flex w-full overflow-hidden">
        <AppSidebar activeView={activeView as any} onViewChange={setActiveView as any} />
        <div className="flex-1 flex flex-col h-screen overflow-hidden">
          <header className="h-12 flex items-center border-b border-border bg-card px-2 flex-shrink-0">
            <SidebarTrigger className="mr-2" />
            <h2 className="text-sm font-semibold capitalize">
              {activeView === "inbox" ? "Inbox" : activeView.replace("-", " ")}
            </h2>
          </header>
          <main className="flex-1 overflow-hidden relative">
            {activeView === "inbox" && <Dashboard />}
            {activeView === "outreach" && <ColdOutreach />}
            {activeView === "settings" && <CrmSettings />}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Index;
