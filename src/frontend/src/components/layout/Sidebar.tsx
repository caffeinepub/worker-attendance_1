import type { ViewType } from "@/App";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import { cn } from "@/lib/utils";
import {
  CheckSquare,
  ClipboardCheck,
  History,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

interface NavItem {
  id: ViewType;
  label: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "attendance", label: "Mark Attendance", icon: CheckSquare },
  { id: "workers", label: "Workers", icon: Users },
  { id: "payments", label: "Payments", icon: Wallet },
  { id: "history", label: "History", icon: History },
];

interface SidebarProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  isAdmin: boolean;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function SidebarContent({
  currentView,
  onNavigate,
  isAdmin,
}: Omit<SidebarProps, "mobileOpen" | "onMobileClose">) {
  const { login, clear, identity, isLoggingIn, isInitializing } =
    useInternetIdentity();

  const principalShort = identity
    ? `${identity.getPrincipal().toString().slice(0, 12)}...`
    : null;

  return (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-sidebar-border flex-shrink-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary/20">
          <ClipboardCheck className="h-4.5 w-4.5 text-sidebar-primary" />
        </div>
        <div>
          <p className="font-bold text-sm tracking-tight text-sidebar-foreground">
            WorkAttend
          </p>
          <p className="text-[10px] text-sidebar-foreground/50 leading-none mt-0.5">
            Attendance Tracker
          </p>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => onNavigate(item.id)}
              data-ocid={`nav.${item.id}.link`}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-primary/15 text-sidebar-primary"
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent",
              )}
            >
              <Icon
                className={cn(
                  "h-4.5 w-4.5 flex-shrink-0",
                  isActive
                    ? "text-sidebar-primary"
                    : "text-sidebar-foreground/50",
                )}
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      <Separator className="bg-sidebar-border" />

      {/* Auth section */}
      <div className="px-3 py-4 space-y-2 flex-shrink-0">
        {identity ? (
          <>
            <div className="px-3 py-2 rounded-md bg-sidebar-accent">
              <div className="flex items-center gap-2 mb-1">
                {isAdmin && (
                  <Badge
                    variant="secondary"
                    className="text-[10px] px-1.5 py-0 h-4 bg-sidebar-primary/20 text-sidebar-primary border-0"
                    data-ocid="nav.admin.badge"
                  >
                    <ShieldCheck className="h-2.5 w-2.5 mr-1" />
                    Admin
                  </Badge>
                )}
              </div>
              <p className="text-[11px] text-sidebar-foreground/60 font-mono truncate">
                {principalShort}
              </p>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent text-sm h-9"
              onClick={clear}
              data-ocid="nav.logout.button"
            >
              <LogOut className="h-4 w-4" />
              Log Out
            </Button>
          </>
        ) : (
          <Button
            className="w-full gap-2 bg-sidebar-primary hover:bg-sidebar-primary/90 text-sidebar-primary-foreground text-sm h-9"
            onClick={login}
            disabled={isLoggingIn || isInitializing}
            data-ocid="nav.login.button"
          >
            {isLoggingIn ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {isLoggingIn ? "Logging in..." : "Log In"}
          </Button>
        )}
      </div>
    </div>
  );
}

export default function Sidebar({
  currentView,
  onNavigate,
  isAdmin,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:flex flex-col w-64 flex-shrink-0">
        <SidebarContent
          currentView={currentView}
          onNavigate={onNavigate}
          isAdmin={isAdmin}
        />
      </div>

      {/* Mobile Sheet */}
      <Sheet open={mobileOpen} onOpenChange={onMobileClose}>
        <SheetContent
          side="left"
          className="p-0 w-64 border-0"
          data-ocid="nav.sheet"
        >
          <SidebarContent
            currentView={currentView}
            onNavigate={onNavigate}
            isAdmin={isAdmin}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
