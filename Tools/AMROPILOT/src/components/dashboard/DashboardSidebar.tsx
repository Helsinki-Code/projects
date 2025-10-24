import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  FileText,
  BarChart3,
  Target,
  CreditCard,
  Globe,
  LogOut,
  User as UserIcon,
  Settings,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import amroPilotLogo from "@/assets/amro-pilot-logo.png";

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

interface DashboardSidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  user?: User | null;
  profile?: Profile | null;
  onSignOut?: () => void;
}

export const DashboardSidebar = ({
  activeTab,
  onTabChange,
  collapsed = false,
  onToggleCollapse,
  user,
  profile,
  onSignOut
}: DashboardSidebarProps) => {

  const navigationItems = [
    {
      icon: Globe,
      label: "Website Analyzer",
      description: "Analyze URLs and extract keywords",
      tabValue: "analyze"
    },
    {
      icon: Sparkles,
      label: "Article Generator",
      description: "Create AI-powered articles",
      tabValue: "generate"
    },
    {
      icon: Target,
      label: "Ranking Tracker",
      description: "Monitor your search rankings",
      tabValue: "rankings"
    },
    {
      icon: FileText,
      label: "My Articles",
      description: "View generated content",
      tabValue: "articles"
    },
    {
      icon: CreditCard,
      label: "Credits",
      description: "Manage your credits",
      tabValue: "credits"
    }
  ];

  return (
    <aside className="w-80 bg-gradient-to-b from-card to-card/80 border-r border-border/50 p-6 min-h-screen">
      {/* Logo and Brand */}
      <div className="flex items-center gap-3 mb-8 pb-6 border-b border-border/30">
        <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20">
          <img
            src={amroPilotLogo}
            alt="AMRO Pilot"
            className="h-8 w-8"
          />
        </div>
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            AMRO Pilot AI
          </h1>
          <p className="text-xs text-muted-foreground">Content Creation Suite</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="space-y-2">
        {navigationItems.map((item) => {
          const isActive = activeTab === item.tabValue || (activeTab === "analyze" && item.tabValue === "analyze");
          const Icon = item.icon;

          return (
            <button
              key={item.tabValue}
              onClick={() => onTabChange?.(item.tabValue)}
              className={`group flex items-center gap-3 p-4 rounded-lg transition-all duration-200 w-full text-left ${
                isActive
                  ? "bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-primary shadow-sm"
                  : "hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5 hover:border hover:border-primary/10 text-muted-foreground hover:text-foreground"
              }`}
            >
              <div className={`p-2 rounded-md transition-colors ${
                isActive
                  ? "bg-gradient-to-br from-primary/20 to-accent/20"
                  : "bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-primary/10 group-hover:to-accent/10"
              }`}>
                <Icon className={`h-4 w-4 ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-primary'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-sm ${isActive ? 'text-primary' : 'text-foreground group-hover:text-primary'}`}>
                  {item.label}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

    </aside>
  );
};
