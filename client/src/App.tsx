import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Kiosk from "./pages/Kiosk";
import Cameras from "./pages/Cameras";
import Doctors from "./pages/Doctors";
import Alerts from "@/pages/Alerts";
import Patients from "@/pages/Patients";
import CameraMonitor from "@/pages/CameraMonitor";
import { useAuth } from "@/_core/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

const CAMERA_ROLES = ["camera_1", "camera_2", "camera_3", "camera_4"];

function CameraRoute() {
  const [location] = useLocation();
  const { user } = useAuth();
  const match = location.match(/^\/camera-monitor\/?(camera_[1-4])?$/);
  const paramId = match?.[1] ?? "";
  const role = user?.role ?? "";
  const cameraId = CAMERA_ROLES.includes(role) ? role : paramId;
  if (!cameraId) return <NotFound />;
  return <CameraMonitor cameraId={cameraId} />;
}

function RoleRedirect() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  useEffect(() => {
    if (!user) return;
    if (user.role === "kiosk") navigate("/kiosk");
    else if (user.role?.startsWith("camera_")) navigate("/camera-monitor");
    else navigate("/dashboard");
  }, [user, navigate]);
  return null;
}

function Router() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const isDoctor = user?.role === "doctor" || user?.role === "admin";
  const isKiosk = user?.role === "kiosk";
  const isCamera = user?.role?.startsWith("camera_");

  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/home-redirect"}><RoleRedirect /></Route>

      <Route path={"/dashboard"}>
        {isDoctor ? <Dashboard /> : <NotFound />}
      </Route>

      {isDoctor && <Route path={"/cameras"} component={Cameras} />}
      {isDoctor && <Route path={"/doctors"} component={Doctors} />}
      {isDoctor && <Route path={"/alerts"} component={Alerts} />}
      {isDoctor && <Route path={"/patients"} component={Patients} />}

      {isKiosk && <Route path={"/kiosk"} component={Kiosk} />}

      {isCamera && <Route path={"/camera-monitor"}><CameraRoute /></Route>}
      {isCamera && <Route path={"/camera-monitor/:cameraId"}><CameraRoute /></Route>}

      <Route path={"/404"} component={NotFound} />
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
