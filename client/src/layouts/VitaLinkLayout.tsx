import { useState, type ReactNode } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Bell, Menu, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

interface VitaLinkLayoutProps {
  children: ReactNode;
}

export default function VitaLinkLayout({ children }: VitaLinkLayoutProps) {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [unreadAlerts, setUnreadAlerts] = useState(0);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  // Navigation items based on user role
  interface NavItem {
    label: string;
    icon: string;
    href: string;
    badge?: number;
  }

  const getNavItems = (): NavItem[] => {
    const baseItems: NavItem[] = [
      { label: "Dashboard", icon: "📊", href: "/dashboard" },
    ];

    if (user?.role === "admin" || user?.role === "doctor") {
      return [
        ...baseItems,
        { label: "Pacientes", icon: "👥", href: "/patients" },
        { label: "Cámaras", icon: "📹", href: "/cameras" },
        { label: "Médicos", icon: "👨‍⚕️", href: "/doctors" },
        { label: "Alertas", icon: "🚨", href: "/alerts", badge: unreadAlerts },
      ];
    }

    if (user?.role === "kiosk") {
      return [
        { label: "Autoadmisión", icon: "📋", href: "/kiosk" },
      ];
    }

    if (user?.role?.startsWith("camera_")) {
      return [
        { label: "Monitoreo", icon: "📹", href: "/camera-monitor" },
      ];
    }

    return baseItems;
  };

  const navItems = getNavItems();

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-gradient-to-b from-slate-900 to-slate-800 border-r border-slate-700 transition-all duration-300 flex flex-col`}
      >
        {/* Logo */}
        <div className="p-4 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg">
              V
            </div>
            {sidebarOpen && (
              <div>
                <div className="text-white font-bold text-sm">VitaLink</div>
                <div className="text-slate-400 text-xs">Emergency Mgmt</div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition-colors relative group"
            >
              <span className="text-xl">{item.icon}</span>
              {sidebarOpen && (
                <>
                  <span className="text-sm font-medium">{item.label}</span>
                  {item.badge && item.badge > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </a>
          ))}
        </nav>

        {/* User Info */}
        <div className="border-t border-slate-700 p-4 space-y-2">
          {sidebarOpen && (
            <div className="text-xs">
              <div className="text-slate-300 font-medium truncate">{user?.name}</div>
              <div className="text-slate-500 text-xs capitalize">{user?.role}</div>
            </div>
          )}
          <Button
            onClick={handleLogout}
            variant="ghost"
            size="sm"
            className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700"
          >
            <LogOut className="w-4 h-4" />
            {sidebarOpen && <span className="ml-2">Cerrar sesión</span>}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              variant="ghost"
              size="sm"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-2xl font-bold text-slate-900">VitaLink</h1>
          </div>

          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              className="relative"
            >
              <Bell className="w-5 h-5 text-slate-600" />
              {unreadAlerts > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              )}
            </Button>
            <Button variant="ghost" size="sm">
              <Settings className="w-5 h-5 text-slate-600" />
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>

    </div>
  );
}
