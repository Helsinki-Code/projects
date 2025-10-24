import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Bot, Settings, FileText, TestTube2, BarChart3, Palette } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const menuItems = [
  { title: "Settings", url: "", icon: Settings },
  { title: "Test Bot", url: "/test", icon: TestTube2 },
  { title: "Knowledge", url: "/knowledge", icon: FileText },
  { title: "Customize", url: "/customize", icon: Palette },
  { title: "Analytics", url: "/analytics", icon: BarChart3 },
];

export function BotSidebar() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  
  const isActive = (path: string) => {
    const fullPath = `/bot/${id}${path}`;
    return location.pathname === fullPath;
  };

  return (
    <Sidebar className={isCollapsed ? "w-14" : "w-60"}>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const fullPath = `/bot/${id}${item.url}`;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      onClick={() => navigate(fullPath)}
                      className={isActive(item.url) ? "bg-muted text-primary font-medium" : ""}
                    >
                      <item.icon className="w-4 h-4" />
                      {!isCollapsed && <span>{item.title}</span>}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}