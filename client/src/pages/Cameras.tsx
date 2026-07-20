import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import VitaLinkLayout from "@/layouts/VitaLinkLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { CameraStatus, CameraEvent } from "@shared/types";

const CAMERA_IDS = ["camera_1", "camera_2", "camera_3", "camera_4"] as const;
type CameraId = (typeof CAMERA_IDS)[number];

const EVENT_TYPES = {
  fall: { label: "Caída", icon: "🚨", color: "red" },
  immobility: { label: "Inmovilidad", icon: "⏸️", color: "orange" },
  eye_closure: { label: "Cierre de ojos", icon: "👁️", color: "yellow" },
  unconsciousness: { label: "Inconsciencia", icon: "😴", color: "red" },
  movement: { label: "Movimiento", icon: "🚶", color: "green" },
  normal: { label: "Normal", icon: "✅", color: "green" },
} as const;

const EVENT_TYPE_KEYS = Object.keys(EVENT_TYPES) as Array<keyof typeof EVENT_TYPES>;
const SEVERITIES = ["low", "medium", "high", "critical"] as const;
type Severity = (typeof SEVERITIES)[number];

export default function Cameras() {
  const [cameraStates, setCameraStates] = useState<Partial<Record<CameraId, CameraStatus>>>({});
  const [selectedCamera, setSelectedCamera] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Fetch camera status
  const { data: cameraStatus, refetch } = trpc.cameras.getStatus.useQuery();
  const { data: recentEvents } = trpc.cameras.getRecentEvents.useQuery(20);

  // Mutations
  const createEventMutation = trpc.cameras.createEvent.useMutation({
    onSuccess: () => {
      toast.success("Evento registrado");
      refetch();
    },
  });

  const updateStatusMutation = trpc.cameras.updateStatus.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  // Initialize camera states
  useEffect(() => {
    if (cameraStatus) {
      const states: Partial<Record<CameraId, CameraStatus>> = {};
      cameraStatus.forEach((cam) => {
        states[cam.cameraId as CameraId] = cam;
      });
      setCameraStates(states);
    }
  }, [cameraStatus]);

  // Simulate events
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(() => {
      const randomCamera = CAMERA_IDS[Math.floor(Math.random() * CAMERA_IDS.length)];
      const randomEvent = EVENT_TYPE_KEYS[Math.floor(Math.random() * EVENT_TYPE_KEYS.length)];
      const severity: Severity = SEVERITIES[Math.floor(Math.random() * SEVERITIES.length)];

      createEventMutation.mutate({
        cameraId: randomCamera,
        eventType: randomEvent,
        severity,
        personDetected: Math.floor(Math.random() * 3) + 1,
        confidence: Math.random() * 0.3 + 0.7,
      });
    }, 15000); // Every 15 seconds

    return () => clearInterval(interval);
  }, [isSimulating]);

  const handleSimulateEvent = (cameraId: string) => {
    const eventTypes: Array<keyof typeof EVENT_TYPES> = ["fall", "immobility", "eye_closure", "unconsciousness"];
    const randomEvent = eventTypes[Math.floor(Math.random() * eventTypes.length)];

    createEventMutation.mutate({
      cameraId,
      eventType: randomEvent,
      severity: "critical",
      personDetected: 1,
      confidence: 0.95,
    });
  };

  const handleToggleCamera = (cameraId: string) => {
    const currentState = cameraStates[cameraId];
    updateStatusMutation.mutate({
      cameraId,
      isOnline: !currentState?.isOnline,
    });
  };

  return (
    <VitaLinkLayout>
      <div className="p-6 space-y-6">
        {/* Controls */}
        <Card className="p-4 bg-white border">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Control de Cámaras</h2>
            <Button
              onClick={() => setIsSimulating(!isSimulating)}
              variant={isSimulating ? "destructive" : "default"}
            >
              {isSimulating ? "Detener Simulación" : "Iniciar Simulación"}
            </Button>
          </div>
        </Card>

        {/* Camera Grid */}
        <div className="grid grid-cols-2 gap-6">
          {CAMERA_IDS.map((cameraId) => {
            const state = cameraStates[cameraId] || {
              isOnline: false,
              personCount: 0,
              lastAlert: null,
            };

            return (
              <Card
                key={cameraId}
                className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => setSelectedCamera(cameraId)}
              >
                {/* Camera Feed */}
                <div className="relative bg-slate-900 aspect-video flex items-center justify-center overflow-hidden">
                  {/* Simulated video feed */}
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-6xl mb-2">📹</div>
                      <div className="text-slate-400 text-sm">{cameraId}</div>
                    </div>
                  </div>

                  {/* Status badges */}
                  <div className="absolute top-3 right-3 flex gap-2 z-10">
                    {state.isOnline ? (
                      <Badge className="bg-green-600 text-white animate-pulse">
                        EN VIVO
                      </Badge>
                    ) : (
                      <Badge className="bg-slate-600 text-white">OFFLINE</Badge>
                    )}
                  </div>

                  {/* Person count */}
                  {state.personCount > 0 && (
                    <div className="absolute bottom-3 left-3 bg-slate-900 bg-opacity-75 text-white px-3 py-1 rounded text-sm">
                      {state.personCount} persona{state.personCount > 1 ? "s" : ""}
                    </div>
                  )}

                  {/* Alert indicator */}
                  {state.lastAlert && (
                    <div className="absolute bottom-3 right-3 bg-red-600 text-white px-3 py-1 rounded text-sm animate-pulse">
                      ⚠️ ALERTA
                    </div>
                  )}
                </div>

                {/* Camera Info */}
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">{cameraId}</h3>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleCamera(cameraId);
                        }}
                      >
                        {state.isOnline ? "Desconectar" : "Conectar"}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSimulateEvent(cameraId);
                        }}
                      >
                        Simular Evento
                      </Button>
                    </div>
                  </div>

                  <div className="text-sm text-slate-600">
                    <div>Estado: {state.isOnline ? "En línea" : "Desconectada"}</div>
                    <div>Personas detectadas: {state.personCount}</div>
                    {state.lastAlert && (
                      <div className="text-red-600 font-semibold">
                        Última alerta: {new Date(state.lastAlert).toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Recent Events */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Eventos Recientes</h2>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {(recentEvents ?? []).map((event: CameraEvent) => {
              const eventInfo =
                EVENT_TYPES[event.eventType as keyof typeof EVENT_TYPES] ||
                EVENT_TYPES.normal;

              return (
                <div
                  key={event.id}
                  className={`p-4 rounded-lg border-l-4 ${
                    event.severity === "critical"
                      ? "bg-red-50 border-red-400"
                      : event.severity === "high"
                      ? "bg-orange-50 border-orange-400"
                      : "bg-slate-50 border-slate-400"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">{eventInfo.icon}</span>
                        <span className="font-semibold text-slate-900">
                          {eventInfo.label}
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            event.severity === "critical"
                              ? "bg-red-100 text-red-800"
                              : event.severity === "high"
                              ? "bg-orange-100 text-orange-800"
                              : "bg-slate-100 text-slate-800"
                          }
                        >
                          {event.severity}
                        </Badge>
                      </div>
                      <div className="text-sm text-slate-600">
                        {event.cameraId} • {event.personDetected} persona(s) •{" "}
                        {Math.round(event.confidence * 100)}% confianza
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {new Date(event.createdAt).toLocaleString()}
                      </div>
                    </div>
                    {event.severity === "critical" && (
                      <div className="ml-4 animate-pulse">
                        <Badge className="bg-red-600 text-white">CRÍTICO</Badge>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {(!recentEvents || recentEvents.length === 0) && (
              <div className="text-center text-slate-500 py-8">
                No hay eventos registrados
              </div>
            )}
          </div>
        </Card>
      </div>
    </VitaLinkLayout>
  );
}
