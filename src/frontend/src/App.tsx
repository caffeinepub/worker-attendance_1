import Sidebar from "@/components/layout/Sidebar";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { useActor } from "@/hooks/useActor";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import Dashboard from "@/pages/Dashboard";
import History from "@/pages/History";
import MarkAttendance from "@/pages/MarkAttendance";
import Payments from "@/pages/Payments";
import Workers from "@/pages/Workers";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, Menu } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useContext, useState } from "react";

export type ViewType =
  | "dashboard"
  | "attendance"
  | "workers"
  | "payments"
  | "history";

interface AppContextValue {
  isAdmin: boolean;
  currentView: ViewType;
  setView: (view: ViewType) => void;
}

const AppContext = createContext<AppContextValue>({
  isAdmin: false,
  currentView: "dashboard",
  setView: () => {},
});

export function useAppContext() {
  return useContext(AppContext);
}

export default function App() {
  const [currentView, setView] = useState<ViewType>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { actor, isFetching } = useActor();
  const { identity } = useInternetIdentity();

  const { data: isAdmin = false } = useQuery({
    queryKey: ["isAdmin", identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor) return false;
      try {
        return await actor.isCallerAdmin();
      } catch {
        return false;
      }
    },
    enabled: !!actor && !isFetching,
  });

  const handleNavigate = (view: ViewType) => {
    setView(view);
    setSidebarOpen(false);
  };

  const renderView = () => {
    switch (currentView) {
      case "dashboard":
        return <Dashboard />;
      case "attendance":
        return <MarkAttendance />;
      case "workers":
        return <Workers />;
      case "payments":
        return <Payments />;
      case "history":
        return <History />;
    }
  };

  return (
    <AppContext.Provider value={{ isAdmin, currentView, setView }}>
      <div className="flex h-screen bg-background overflow-hidden">
        <Sidebar
          currentView={currentView}
          onNavigate={handleNavigate}
          isAdmin={isAdmin}
          mobileOpen={sidebarOpen}
          onMobileClose={() => setSidebarOpen(false)}
        />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Mobile header */}
          <header className="lg:hidden flex items-center gap-3 px-4 h-14 bg-sidebar text-sidebar-foreground border-b border-sidebar-border flex-shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="text-sidebar-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent"
              onClick={() => setSidebarOpen(true)}
              data-ocid="nav.open_modal_button"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-sidebar-primary" />
              <span className="font-semibold text-sm tracking-tight">
                WorkAttend
              </span>
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.main
              key={currentView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="flex-1 overflow-y-auto"
            >
              {renderView()}
            </motion.main>
          </AnimatePresence>

          <footer className="flex-shrink-0 border-t border-border bg-card px-6 py-2.5">
            <p className="text-center text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()}. Built with ❤️ using{" "}
              <a
                href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-foreground transition-colors"
              >
                caffeine.ai
              </a>
            </p>
          </footer>
        </div>
        <Toaster richColors position="top-right" />
      </div>
    </AppContext.Provider>
  );
}
