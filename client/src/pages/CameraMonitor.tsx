import { trpc } from "@/lib/trpc";
import VitaLinkLayout from "@/layouts/VitaLinkLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CameraEvent } from "@shared/types";
import { toast } from "sonner";
import { useEffect, useState } from "react";

const EVENT_TYPES: Record<string, { label: string; icon: string }> = {
  fall: { label: "Caída", icon: "🚨" },
  immobility: { label: "Inmovilidad", icon: "⏸️" },
  eye_closure: { label: "Cierre de ojos", icon: "👁️" },
  unconsciousness: { label: "Inconsciencia", icon: "😴" },
  movement: { label: "Movimiento", icon: "🚶" },
  normal: { label: "Normal", icon: "✅" },
};

export default function CameraMonitor({ cameraId }: { cameraId: string }) {
  const { data: status, refetch } = trpc.cameras.getStatusById.useQuery(cameraId);
  const { data: recentEvents } = trpc.cameras.getRecentEvents.useQuery(20);
  const updateStatusMutation = trpc.cameras.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Estado actualizado");
      refetch();
    },
  });
  const createEventMutation = trpc.cameras.createEvent.useMutation({
    onSuccess: () => {
      toast.success("Evento reportado");
      refetch();
    },
  });

  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    if (status) setIsOnline(Boolean(status.isOnline));
  }, [status]);

  const cameraEvents = (recentEvents ?? []).filter((e: CameraEvent) => e.cameraId === cameraId);

  return (
    <VitaLinkLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Cámara {cameraId}</h1>
            <p className="text-sm text-slate-500">Monitoreo en tiempo real</p>
          </div>
          <Badge variant={isOnline ? "default" : "secondary"}>
            {isOnline ? "En línea" : "Desconectada"}
          </Badge>
        </div>

        <Card className="p-6 space-y-4">
          <div className="aspect-video bg-slate-900 rounded-lg flex items-center justify-center text-white">
            <span className="text-6xl">📹</span>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() =>
                updateStatusMutation.mutate({ cameraId, isOnline: !isOnline })
              }
            >
              {isOnline ? "Marcar desconectada" : "Marcar en línea"}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                createEventMutation.mutate({
                  cameraId,
                  eventType: "movement",
                  severity: "low",
                })
              }
            >
              Reportar movimiento
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                createEventMutation.mutate({
                  cameraId,
                  eventType: "fall",
                  severity: "critical",
                })
              }
            >
              Reportar caída
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Eventos recientes</h2>
          <div className="space-y-2">
            {cameraEvents.length === 0 && (
              <p className="text-sm text-slate-500">Sin eventos recientes.</p>
            )}
            {cameraEvents.map((ev: CameraEvent) => (
              <div
                key={ev.id}
                className="flex items-center justify-between border-b py-2"
              >
                <span>
                  {EVENT_TYPES[ev.eventType]?.icon ?? "•"}{" "}
                  {EVENT_TYPES[ev.eventType]?.label ?? ev.eventType}
                </span>
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{ev.severity}</Badge>
                  <span className="text-xs text-slate-500">
                    {new Date(ev.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </VitaLinkLayout>
  );
}
