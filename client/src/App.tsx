import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Kiosk from "./pages/Kiosk";
import Cameras from "./pages/Cameras";
import Doctors from "./pages/Doctors";
import Alerts from "./pages/Alerts";
import Patients from "./pages/Patients";
import { useAuth } from "./_core/hooks/useAuth";
import { Loader2 } from "lucide-react";

function Router() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // Role-based route protection
  const isDoctor = user?.role === "doctor" || user?.role === "admin";
  const isKiosk = user?.role === "kiosk";
  const isCamera = user?.role?.startsWith("camera_");

  return (
    <Switch>
      <Route path={"/"} component={Home} />
      
      {/* Doctor/Admin routes */}
      {isDoctor && (
        <>
          <Route path={"/dashboard"} component={Dashboard} />
          <Route path={"/cameras"} component={Cameras} />
          <Route path={"/doctors"} component={Doctors} />
          <Route path={"/alerts"} component={Alerts} />
          <Route path={"/patients"} component={Patients} />
        </>
      )}

      {/* Kiosk routes */}
      {isKiosk && (
        <Route path={"/kiosk"} component={Kiosk} />
      )}

      {/* Default to dashboard if authenticated */}
      {user && !isKiosk && !isCamera && (
        <Route path={"/dashboard"} component={Dashboard} />
      )}

      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
