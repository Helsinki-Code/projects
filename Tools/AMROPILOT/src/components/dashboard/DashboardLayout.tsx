import React, { useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Sidebar, SidebarBody, DesktopSidebar, MobileSidebar } from "@/components/ui/expandable-sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, CreditCard, User as UserIcon, LogOut, Menu } from "lucide-react";

interface User {
  id: string;
  email: string;
  full_name?: string;
}

interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  credits: number;
  total_credits_purchased: number;
  created_at: string;
  updated_at: string;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
  isAdmin: boolean;
  isSuperAdmin?: boolean;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  user?: User | null;
  profile?: Profile | null;
  onSignOut?: () => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  isAdmin,
  isSuperAdmin = false,
  activeTab,
  onTabChange,
  user,
  profile,
  onSignOut
}) => {
  const [activeSection, setActiveSection] = useState("users");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-background">
      {isAdmin ? (
        <AdminSidebar
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          isSuperAdmin={isSuperAdmin}
        />
      ) : (
        <Sidebar
          open={!sidebarCollapsed}
          setOpen={(open) => setSidebarCollapsed(!open)}
          animate={true}
          isAdmin={isAdmin}
          isSuperAdmin={isSuperAdmin}
          activeTab={activeTab}
          onTabChange={onTabChange}
          profile={profile}
          onSignOut={onSignOut}
        >
          <SidebarBody>
            <DesktopSidebar />
            <MobileSidebar />
          </SidebarBody>
        </Sidebar>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-h-screen bg-gradient-to-br from-background via-background/95 to-primary/5">
        {/* Main Content - Header is now integrated in MobileSidebar */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
};
