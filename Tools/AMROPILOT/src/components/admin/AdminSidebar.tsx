import { Users, FileText, CreditCard, TrendingUp, BarChart3, DollarSign, ChevronLeft, ChevronRight, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface AdminSidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  isSuperAdmin: boolean;
}

export function AdminSidebar({ activeSection, onSectionChange, collapsed, onToggleCollapse, isSuperAdmin }: AdminSidebarProps) {
  const menuItems = [
    { id: "users", label: "User Management", icon: Users },
    { id: "content", label: "Content Management", icon: FileText },
    { id: "credits", label: "Credit Management", icon: CreditCard },
    { id: "sales", label: "Sales Dashboard", icon: TrendingUp },
    { id: "revenue", label: "Revenue Analytics", icon: DollarSign },
    { id: "analytics", label: "Platform Analytics", icon: BarChart3 },
    { id: "transactions", label: "Transactions", icon: DollarSign },
  ];

  // Add super admin only items
  if (isSuperAdmin) {
    menuItems.push({ id: "settings", label: "System Settings", icon: Settings });
  }

  return (
    <div className={cn(
      "bg-card border-r border-border transition-all duration-300 flex flex-col",
      collapsed ? "w-16" : "w-64"
    )}>
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          {!collapsed && (
            <h2 className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Admin Panel
            </h2>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="ml-auto"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Button
              key={item.id}
              variant={activeSection === item.id ? "secondary" : "ghost"}
              className={cn(
                "w-full justify-start",
                collapsed && "justify-center px-2"
              )}
              onClick={() => onSectionChange(item.id)}
            >
              <Icon className={cn("h-4 w-4", !collapsed && "mr-2")} />
              {!collapsed && <span>{item.label}</span>}
            </Button>
          );
        })}
      </nav>
    </div>
  );
}