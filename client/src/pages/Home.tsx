import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Heart, Shield, Smartphone, Camera } from "lucide-react";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { startLogin } from "@/const";

export default function Home() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (user && !loading) {
      // Redirect based on role
      if (user.role === "kiosk") {
        navigate("/kiosk");
      } else if (user.role?.startsWith("camera_")) {
        navigate("/camera-monitor");
      } else {
        navigate("/dashboard");
      }
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 to-slate-800">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (user) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900 bg-opacity-50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg">
              V
            </div>
            <div>
              <div className="text-white font-bold text-xl">VitaLink</div>
              <div className="text-slate-400 text-xs">Emergency Management System</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-20">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-white mb-4">
            Sistema Inteligente de Gestión de Urgencias
          </h1>
          <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
            VitaLink optimiza la clasificación y atención de pacientes en salas de emergencia
            mediante triage Manchester, monitoreo en tiempo real y tecnología de IA.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card className="p-6 bg-slate-800 border-slate-700 hover:border-cyan-500 transition-colors">
            <Heart className="w-8 h-8 text-cyan-400 mb-4" />
            <h3 className="text-white font-semibold mb-2">Triage Manchester</h3>
            <p className="text-slate-400 text-sm">
              Clasificación automática de pacientes por nivel de urgencia
            </p>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700 hover:border-cyan-500 transition-colors">
            <Shield className="w-8 h-8 text-cyan-400 mb-4" />
            <h3 className="text-white font-semibold mb-2">Monitoreo en Tiempo Real</h3>
            <p className="text-slate-400 text-sm">
              Seguimiento continuo de pacientes con alertas automáticas
            </p>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700 hover:border-cyan-500 transition-colors">
            <Smartphone className="w-8 h-8 text-cyan-400 mb-4" />
            <h3 className="text-white font-semibold mb-2">Kiosco Inteligente</h3>
            <p className="text-slate-400 text-sm">
              Autoadmisión rápida con medición de signos vitales
            </p>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700 hover:border-cyan-500 transition-colors">
            <Camera className="w-8 h-8 text-cyan-400 mb-4" />
            <h3 className="text-white font-semibold mb-2">Vigilancia con IA</h3>
            <p className="text-slate-400 text-sm">
              Detección de eventos críticos mediante visión por computadora
            </p>
          </Card>
        </div>

        {/* Role Selection */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-white text-center mb-12">
            Selecciona tu rol de acceso
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Doctor/Admin */}
            <Card className="p-8 bg-gradient-to-br from-blue-900 to-blue-800 border-blue-700 hover:border-blue-400 transition-colors cursor-pointer">
              <div className="text-center">
                <div className="text-5xl mb-4">👨‍⚕️</div>
                <h3 className="text-white font-bold text-lg mb-2">Médico</h3>
                <p className="text-blue-200 text-sm mb-6">
                  Acceso al dashboard, pacientes y alertas
                </p>
                <Button
                  onClick={startLogin}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Ingresar como Médico
                </Button>
              </div>
            </Card>

            {/* Kiosk */}
            <Card className="p-8 bg-gradient-to-br from-green-900 to-green-800 border-green-700 hover:border-green-400 transition-colors cursor-pointer">
              <div className="text-center">
                <div className="text-5xl mb-4">📋</div>
                <h3 className="text-white font-bold text-lg mb-2">Kiosco</h3>
                <p className="text-green-200 text-sm mb-6">
                  Autoadmisión y medición de signos vitales
                </p>
                <Button
                  onClick={startLogin}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  Usar Kiosco
                </Button>
              </div>
            </Card>

            {/* Camera 1 */}
            <Card className="p-8 bg-gradient-to-br from-purple-900 to-purple-800 border-purple-700 hover:border-purple-400 transition-colors cursor-pointer">
              <div className="text-center">
                <div className="text-5xl mb-4">📹</div>
                <h3 className="text-white font-bold text-lg mb-2">Cámara 1</h3>
                <p className="text-purple-200 text-sm mb-6">
                  Monitoreo y detección de eventos
                </p>
                <Button
                  onClick={startLogin}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                >
                  Conectar Cámara
                </Button>
              </div>
            </Card>

            {/* Admin */}
            <Card className="p-8 bg-gradient-to-br from-red-900 to-red-800 border-red-700 hover:border-red-400 transition-colors cursor-pointer">
              <div className="text-center">
                <div className="text-5xl mb-4">⚙️</div>
                <h3 className="text-white font-bold text-lg mb-2">Administrador</h3>
                <p className="text-red-200 text-sm mb-6">
                  Acceso completo al sistema
                </p>
                <Button
                  onClick={startLogin}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  Ingresar como Admin
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {/* Info Section */}
        <Card className="p-8 bg-slate-800 border-slate-700">
          <h3 className="text-white font-bold text-lg mb-4">Acerca de VitaLink</h3>
          <p className="text-slate-300 mb-4">
            VitaLink es un sistema integral de gestión de urgencias diseñado para hospitales
            peruanos que buscan optimizar la atención de emergencias. Implementa el protocolo
            de triage Manchester, integra monitoreo por cámaras con IA y proporciona un
            kiosco inteligente para autoadmisión de pacientes.
          </p>
          <p className="text-slate-400 text-sm">
            Versión 1.0 • © 2026 VitaLink Health Technologies
          </p>
        </Card>
      </main>
    </div>
  );
}
