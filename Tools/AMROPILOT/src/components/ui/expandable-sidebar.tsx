"use client";
import { cn } from "@/lib/utils";
import React, { useState, createContext, useContext } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { IconMenu2, IconX } from "@tabler/icons-react";
import {
  Globe,
  Sparkles,
  Target,
  FileText,
  CreditCard,
  User as UserIcon,
  Settings,
  LogOut,
  Shield,
  Users,
  BarChart3,
  Search
} from "lucide-react";
import amroPilotLogo from "@/assets/amro-pilot-logo.png";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Links {
  label: string;
  description?: string;
  tabValue?: string;
  icon: React.JSX.Element | React.ReactNode;
  onClick?: () => void;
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

interface SidebarContextProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  animate: boolean;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  profile?: Profile | null;
  onSignOut?: () => void;
}

const SidebarContext = createContext<SidebarContextProps | undefined>(
  undefined
);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

export const SidebarProvider = ({
  children,
  open: openProp,
  setOpen: setOpenProp,
  animate = true,
  isAdmin = false,
  isSuperAdmin = false,
  activeTab,
  onTabChange,
  profile,
  onSignOut,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  profile?: Profile | null;
  onSignOut?: () => void;
}) => {
  const [openState, setOpenState] = useState(false);

  const open = openProp !== undefined ? openProp : openState;
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState;

  return (
    <SidebarContext.Provider
      value={{
        open,
        setOpen,
        animate,
        isAdmin,
        isSuperAdmin,
        activeTab,
        onTabChange,
        profile,
        onSignOut
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
};

export const Sidebar = ({
  children,
  open,
  setOpen,
  animate,
  isAdmin,
  isSuperAdmin,
  activeTab,
  onTabChange,
  profile,
  onSignOut,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  profile?: Profile | null;
  onSignOut?: () => void;
}) => {
  return (
    <SidebarProvider
      open={open}
      setOpen={setOpen}
      animate={animate}
      isAdmin={isAdmin}
      isSuperAdmin={isSuperAdmin}
      activeTab={activeTab}
      onTabChange={onTabChange}
      profile={profile}
      onSignOut={onSignOut}
    >
      {children}
    </SidebarProvider>
  );
};

export const SidebarBody = (props: React.ComponentProps<typeof motion.div>) => {
  return (
    <>
      <DesktopSidebar {...props} />
      <MobileSidebar {...(props as React.ComponentProps<"div">)} />
    </>
  );
};

export const DesktopSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof motion.div>) => {
  const { open, setOpen, animate, isAdmin, isSuperAdmin, activeTab, onTabChange, profile, onSignOut } = useSidebar();

  // Admin navigation items
  const adminNavigationItems = [
    {
      icon: Users,
      label: "Users",
      description: "Manage user accounts",
      tabValue: "users"
    },
    {
      icon: Shield,
      label: "System",
      description: "System settings",
      tabValue: "system"
    }
  ];

  // Regular user navigation items
  const userNavigationItems = [
    {
      icon: BarChart3,
      label: "Overview",
      description: "Dashboard summary and analytics",
      tabValue: "overview"
    },
    {
      icon: Sparkles,
      label: "Article Generator",
      description: "Automated workflow: Analyze → Generate",
      tabValue: "generate"
    },
    {
      icon: Search,
      label: "My Keywords",
      description: "View stored keyword library",
      tabValue: "keywords"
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

  const navigationItems = isAdmin ? adminNavigationItems : userNavigationItems;

  return (
    <>
      <motion.div
        className={cn(
          "h-screen hidden md:flex md:flex-col bg-gradient-to-b from-card to-card/80 border-r border-border/50 shrink-0 relative",
          className
        )}
        animate={{
          width: animate ? (open ? "320px" : "80px") : "320px",
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        {...props}
      >
        <div className="flex flex-col h-full">
          {/* Logo and Brand */}
          <div className="p-4 border-b border-border/30">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 shrink-0">
                <img
                  src={amroPilotLogo}
                  alt="AMRO Pilot"
                  className="h-8 w-8"
                />
              </div>
              <motion.div
                animate={{
                  opacity: animate ? (open ? 1 : 0) : 1,
                  display: animate ? (open ? "block" : "none") : "block",
                }}
                className="min-w-0"
              >
                <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  AMRO Pilot AI
                </h1>
                <p className="text-xs text-muted-foreground truncate">
                  {isAdmin ? "Admin Dashboard" : "Content Creation Suite"}
                </p>
              </motion.div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {navigationItems.map((item) => {
              const isActive = activeTab === item.tabValue;
              const Icon = item.icon;

              return (
                <button
                  key={item.tabValue}
                  onClick={() => onTabChange?.(item.tabValue)}
                  className={cn(
                    "group flex items-center gap-3 p-3 rounded-lg transition-all duration-200 w-full text-left",
                    isActive
                      ? "bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-primary shadow-sm"
                      : "hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5 hover:border hover:border-primary/10 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <div className={cn(
                    "p-2 rounded-md transition-colors flex items-center justify-center shrink-0",
                    isActive
                      ? "bg-gradient-to-br from-primary/20 to-accent/20"
                      : "bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-primary/10 group-hover:to-accent/10"
                  )}>
                    <Icon className={cn(
                      "h-4 w-4",
                      isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-primary'
                    )} />
                  </div>

                  <motion.div
                    animate={{
                      opacity: animate ? (open ? 1 : 0) : 1,
                      display: animate ? (open ? "block" : "none") : "block",
                    }}
                    className="flex-1 min-w-0"
                  >
                    <p className={cn(
                      "font-medium text-sm",
                      isActive ? 'text-primary' : 'text-foreground group-hover:text-primary'
                    )}>
                      {item.label}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {item.description}
                    </p>
                  </motion.div>
                </button>
              );
            })}
          </nav>

          {/* Bottom User Section */}
          {profile && !isAdmin && (
            <div className="p-4 border-t border-border/30">
              {/* Credits Display */}
              <motion.div
                animate={{
                  opacity: animate ? (open ? 1 : 0) : 1,
                  display: animate ? (open ? "block" : "none") : "block",
                }}
                className="mb-4"
              >
                <Badge variant="secondary" className="w-full flex items-center justify-center gap-1">
                  <CreditCard className="h-3 w-3" />
                  {profile.credits || 0} Credits
                </Badge>
              </motion.div>

              {/* User Profile */}
              <div className="space-y-2">
                <button
                  className="group flex items-center gap-3 p-2 rounded-lg transition-all duration-200 w-full text-left hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5"
                >
                  <div className="p-2 rounded-md bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-primary/10 group-hover:to-accent/10 transition-colors shrink-0">
                    <UserIcon className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <motion.div
                    animate={{
                      opacity: animate ? (open ? 1 : 0) : 1,
                      display: animate ? (open ? "block" : "none") : "block",
                    }}
                    className="flex-1 min-w-0"
                  >
                    <p className="text-sm font-medium text-foreground group-hover:text-primary truncate">
                      {profile.full_name || profile.email}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">Profile</p>
                  </motion.div>
                </button>

                <button
                  className="group flex items-center gap-3 p-2 rounded-lg transition-all duration-200 w-full text-left hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5"
                >
                  <div className="p-2 rounded-md bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-primary/10 group-hover:to-accent/10 transition-colors shrink-0">
                    <Settings className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <motion.span
                    animate={{
                      opacity: animate ? (open ? 1 : 0) : 1,
                      display: animate ? (open ? "inline-block" : "none") : "inline-block",
                    }}
                    className="text-sm font-medium text-foreground group-hover:text-primary"
                  >
                    Settings
                  </motion.span>
                </button>

                <button
                  onClick={onSignOut}
                  className="group flex items-center gap-3 p-2 rounded-lg transition-all duration-200 w-full text-left hover:bg-gradient-to-r hover:from-destructive/5 hover:to-destructive/5 text-destructive"
                >
                  <div className="p-2 rounded-md bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-destructive/10 group-hover:to-destructive/10 transition-colors shrink-0">
                    <LogOut className="h-4 w-4" />
                  </div>
                  <motion.span
                    animate={{
                      opacity: animate ? (open ? 1 : 0) : 1,
                      display: animate ? (open ? "inline-block" : "none") : "inline-block",
                    }}
                    className="text-sm font-medium"
                  >
                    Sign Out
                  </motion.span>
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
};

export const MobileSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const { open, setOpen, isAdmin, activeTab, onTabChange, profile, onSignOut } = useSidebar();

  // Admin navigation items
  const adminNavigationItems = [
    {
      icon: Users,
      label: "Users",
      description: "Manage user accounts",
      tabValue: "users"
    },
    {
      icon: Shield,
      label: "System",
      description: "System settings",
      tabValue: "system"
    }
  ];

  // Regular user navigation items
  const userNavigationItems = [
    {
      icon: BarChart3,
      label: "Overview",
      description: "Dashboard summary and analytics",
      tabValue: "overview"
    },
    {
      icon: Sparkles,
      label: "Article Generator",
      description: "Automated workflow: Analyze → Generate",
      tabValue: "generate"
    },
    {
      icon: Search,
      label: "My Keywords",
      description: "View stored keyword library",
      tabValue: "keywords"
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

  const navigationItems = isAdmin ? adminNavigationItems : userNavigationItems;

  return (
    <>
      {/* Mobile Header */}
      <div
        className={cn(
          "h-16 px-4 flex flex-row md:hidden items-center justify-between bg-gradient-to-r from-card to-card/80 border-b border-border/50 w-full"
        )}
        {...props}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20">
            <img
              src={amroPilotLogo}
              alt="AMRO Pilot"
              className="h-6 w-6"
            />
          </div>
          <div>
            <h1 className="text-sm font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              AMRO Pilot AI
            </h1>
          </div>
        </div>

        {/* Toggle Button */}
        <div className="flex items-center gap-2">
          {profile && !isAdmin && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <CreditCard className="h-3 w-3" />
              {profile.credits || 0}
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setOpen(!open)}
          >
            <IconMenu2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Mobile Overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ x: "-100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "-100%", opacity: 0 }}
            transition={{
              duration: 0.3,
              ease: "easeInOut",
            }}
            className={cn(
              "fixed h-full w-full inset-0 bg-gradient-to-b from-background to-background/95 z-[100] flex flex-col p-6 md:hidden",
              className
            )}
          >
            {/* Close Button */}
            <div
              className="absolute right-6 top-6 z-50 text-primary cursor-pointer hover:text-primary/80 transition-colors"
              onClick={() => setOpen(false)}
            >
              <IconX className="h-6 w-6" />
            </div>

            {/* Logo and Brand */}
            <div className="mb-8 pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20">
                  <img
                    src={amroPilotLogo}
                    alt="AMRO Pilot"
                    className="h-8 w-8"
                  />
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                    AMRO Pilot AI
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    {isAdmin ? "Admin Dashboard" : "Content Creation Suite"}
                  </p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-3">
              {navigationItems.map((item) => {
                const isActive = activeTab === item.tabValue;
                const Icon = item.icon;

                return (
                  <button
                    key={item.tabValue}
                    onClick={() => {
                      onTabChange?.(item.tabValue);
                      setOpen(false);
                    }}
                    className={cn(
                      "group flex items-center gap-4 p-4 rounded-lg transition-all duration-200 w-full text-left",
                      isActive
                        ? "bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-primary shadow-sm"
                        : "hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5 hover:border hover:border-primary/10 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <div className={cn(
                      "p-3 rounded-md transition-colors flex items-center justify-center",
                      isActive
                        ? "bg-gradient-to-br from-primary/20 to-accent/20"
                        : "bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-primary/10 group-hover:to-accent/10"
                    )}>
                      <Icon className={cn(
                        "h-5 w-5",
                        isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-primary'
                      )} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "font-medium text-base",
                        isActive ? 'text-primary' : 'text-foreground group-hover:text-primary'
                      )}>
                        {item.label}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* Bottom User Section */}
            {profile && !isAdmin && (
              <div className="border-t border-border/30 pt-6 space-y-3">
                <button
                  className="group flex items-center gap-4 p-3 rounded-lg transition-all duration-200 w-full text-left hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5"
                  onClick={() => setOpen(false)}
                >
                  <div className="p-3 rounded-md bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-primary/10 group-hover:to-accent/10 transition-colors">
                    <UserIcon className="h-5 w-5 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-base font-medium text-foreground group-hover:text-primary truncate">
                      {profile.full_name || profile.email}
                    </p>
                    <p className="text-sm text-muted-foreground">Profile</p>
                  </div>
                </button>

                <button
                  className="group flex items-center gap-4 p-3 rounded-lg transition-all duration-200 w-full text-left hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5"
                  onClick={() => setOpen(false)}
                >
                  <div className="p-3 rounded-md bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-primary/10 group-hover:to-accent/10 transition-colors">
                    <Settings className="h-5 w-5 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <span className="text-base font-medium text-foreground group-hover:text-primary">
                    Settings
                  </span>
                </button>

                <button
                  onClick={() => {
                    onSignOut?.();
                    setOpen(false);
                  }}
                  className="group flex items-center gap-4 p-3 rounded-lg transition-all duration-200 w-full text-left hover:bg-gradient-to-r hover:from-destructive/5 hover:to-destructive/5 text-destructive"
                >
                  <div className="p-3 rounded-md bg-muted/50 group-hover:bg-gradient-to-br group-hover:from-destructive/10 group-hover:to-destructive/10 transition-colors">
                    <LogOut className="h-5 w-5" />
                  </div>
                  <span className="text-base font-medium">
                    Sign Out
                  </span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export const SidebarLink = ({
  link,
  className,
  isActive = false,
  ...props
}: {
  link: Links;
  className?: string;
  isActive?: boolean;
}) => {
  const { open, animate, onTabChange } = useSidebar();

  const handleClick = (e: React.MouseEvent) => {
    if (link.onClick) {
      e.preventDefault();
      link.onClick();
    } else if (link.tabValue && onTabChange) {
      e.preventDefault();
      onTabChange(link.tabValue);
    }
  };

  const Element = link.href ? "a" : "button";

  return (
    <Element
      href={link.href}
      className={cn(
        "flex items-center justify-start gap-3 group/sidebar py-3 px-3 rounded-lg transition-all duration-200 cursor-pointer w-full text-left",
        isActive
          ? "bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 text-primary shadow-sm"
          : "hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5 hover:border hover:border-primary/10 text-muted-foreground hover:text-foreground",
        className
      )}
      onClick={handleClick}
      {...props}
    >
      <div className={cn(
        "p-2 rounded-md transition-colors flex items-center justify-center shrink-0",
        isActive
          ? "bg-gradient-to-br from-primary/20 to-accent/20"
          : "bg-muted/50 group-hover/sidebar:bg-gradient-to-br group-hover/sidebar:from-primary/10 group-hover/sidebar:to-accent/10"
      )}>
        {link.icon}
      </div>

      <motion.div
        animate={{
          display: animate ? (open ? "block" : "none") : "block",
          opacity: animate ? (open ? 1 : 0) : 1,
        }}
        className="flex-1 min-w-0"
      >
        <p className={cn(
          "text-sm font-medium group-hover/sidebar:translate-x-1 transition duration-150",
          isActive ? "text-primary" : "text-foreground group-hover/sidebar:text-primary"
        )}>
          {link.label}
        </p>
        {link.description && (
          <p className="text-xs text-muted-foreground truncate">
            {link.description}
          </p>
        )}
      </motion.div>
    </Element>
  );
};