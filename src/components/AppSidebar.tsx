import { MessageSquare, Megaphone, LogOut, Settings, HelpCircle, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  activeView: "inbox" | "outreach" | "settings";
  onViewChange: (view: "inbox" | "outreach" | "settings") => void;
}

export function AppSidebar({ activeView, onViewChange }: Props) {
  const { user, signOut } = useAuth();

  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-[#f0f2f5]">
      <SidebarHeader className="p-4 bg-white border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#00a884] rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm shadow-[#00a884]/20">
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold truncate text-[#111b21]">TravelChat</h1>
            <p className="text-[10px] text-[#667781] font-medium tracking-wide uppercase truncate">Agent Portal</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="bg-white">
        <SidebarGroup>
          <SidebarGroupLabel className="px-4 text-[11px] font-bold text-[#667781] uppercase tracking-widest mt-2 mb-1">
            Core Features
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="px-2 space-y-1">
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeView === "inbox"}
                  onClick={() => onViewChange("inbox")}
                  className={cn(
                    "transition-all duration-200 h-10 px-3",
                    activeView === "inbox" 
                      ? "bg-primary/10 text-primary font-semibold" 
                      : "text-[#54656f] hover:bg-muted"
                  )}
                >
                  <MessageSquare className="w-5 h-5 mr-1" />
                  <span className="text-[13px]">Inbound Chats</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeView === "outreach"}
                  onClick={() => onViewChange("outreach")}
                  className={cn(
                    "transition-all duration-200 h-10 px-3",
                    activeView === "outreach" 
                      ? "bg-primary/10 text-primary font-semibold" 
                      : "text-[#54656f] hover:bg-muted"
                  )}
                >
                  <Megaphone className="w-5 h-5 mr-1" />
                  <span className="text-[13px]">Cold Outreach</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton className="h-10 px-3 text-[#54656f] hover:bg-muted opacity-60">
                  <Users className="w-5 h-5 mr-1" />
                  <span className="text-[13px]">Contacts</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupLabel className="px-4 text-[11px] font-bold text-[#667781] uppercase tracking-widest mb-1">
            System
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="px-2 space-y-1">
              <SidebarMenuItem>
                <SidebarMenuButton 
                  isActive={activeView === "settings"}
                  onClick={() => onViewChange("settings")}
                  className={cn(
                    "transition-all duration-200 h-10 px-3",
                    activeView === "settings" 
                      ? "bg-primary/10 text-primary font-semibold" 
                      : "text-[#54656f] hover:bg-muted"
                  )}
                >
                  <Settings className="w-5 h-5 mr-1" />
                  <span className="text-[13px]">Settings</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton className="h-10 px-3 text-[#54656f] hover:bg-muted opacity-60">
                  <HelpCircle className="w-5 h-5 mr-1" />
                  <span className="text-[13px]">Help Center</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-border bg-white mt-auto">
        <div className="flex items-center gap-2 p-1.5 rounded-lg border border-border/40 bg-muted/20">
          <div className="w-8 h-8 rounded-full bg-[#00a884]/10 flex items-center justify-center text-[13px] font-bold text-[#00a884] flex-shrink-0 border border-[#00a884]/20">
            {(user?.email || "A")[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0 overflow-hidden">
            <p className="text-[11px] font-bold text-[#111b21] truncate">{user?.email?.split('@')[0] || "Agent"}</p>
            <p className="text-[9px] text-[#667781] truncate uppercase">Online</p>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 flex-shrink-0 text-[#ef4444] hover:bg-red-50 hover:text-red-600 rounded-full" 
            onClick={signOut}
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
