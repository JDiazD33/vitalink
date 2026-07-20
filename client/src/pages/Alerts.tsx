import { useState } from "react";
import { trpc } from "@/lib/trpc";
import VitaLinkLayout from "@/layouts/VitaLinkLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import type { Alert } from "@shared/types";

const ALERT_TYPES = {
  critical: {
    label: "Crítica",
    icon: "🚨",
    color: "red",
    bgColor: "bg-red-50",
    borderColor: "border-red-200",
  },
  warning: {
    label: "Advertencia",
    icon: "⚠️",
    color: "orange",
    bgColor: "bg-orange-50",
    borderColor: "border-orange-200",
  },
  info: {
    label: "Informativa",
    icon: "ℹ️",
    color: "blue",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
  },
} as const;

type AlertType = keyof typeof ALERT_TYPES;

const EVENT_TYPES = {
  fall: "Caída detectada",
  immobility: "Inmovilidad prolongada",
  eye_closure: "Cierre de ojos prolongado",
  unconsciousness: "Pérdida de conciencia",
  movement: "Movimiento detectado",
  max_wait_time: "Tiempo máximo de espera",
  vital_abnormal: "Signo vital anormal",
  other: "Otro evento",
} as const;

export default function Alerts() {
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [filter, setFilter] = useState<"all" | AlertType>("all");

  // Fetch alerts
  const { data: alerts, refetch } = trpc.alerts.getUnread.useQuery();

  // Mutations
  const markAsReadMutation = trpc.alerts.markAsRead.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  const resolveMutation = trpc.alerts.resolve.useMutation({
    onSuccess: () => {
      toast.success("Alerta resuelta");
      refetch();
    },
  });

  const handleMarkAsRead = (alertId: number) => {
    markAsReadMutation.mutate(alertId);
  };

  const handleResolve = (alertId: number) => {
    resolveMutation.mutate(alertId);
  };

  // Filter alerts
  const filteredAlerts = (alerts ?? []).filter((alert) => {
    if (filter === "all") return true;
    return alert.type === filter;
  });

  // Group by type
  const alertsByType = {
    critical: filteredAlerts.filter((a) => a.type === "critical"),
    warning: filteredAlerts.filter((a) => a.type === "warning"),
    info: filteredAlerts.filter((a) => a.type === "info"),
  } satisfies Record<AlertType, Alert[]>;

  return (
    <VitaLinkLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-slate-900">Centro de Alertas</h1>
          <div className="text-sm text-slate-600">
            Total: <span className="font-bold">{alerts?.length || 0}</span> alertas
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4 bg-red-50 border-red-200">
            <div className="text-2xl font-bold text-red-600">
              {alertsByType.critical.length}
            </div>
            <div className="text-sm text-red-700">Alertas Críticas</div>
          </Card>
          <Card className="p-4 bg-orange-50 border-orange-200">
            <div className="text-2xl font-bold text-orange-600">
              {alertsByType.warning.length}
            </div>
            <div className="text-sm text-orange-700">Advertencias</div>
          </Card>
          <Card className="p-4 bg-blue-50 border-blue-200">
            <div className="text-2xl font-bold text-blue-600">
              {alertsByType.info.length}
            </div>
            <div className="text-sm text-blue-700">Informativas</div>
          </Card>
        </div>

        {/* Alerts List */}
        <Card className="p-6">
            <Tabs defaultValue="all" onValueChange={(v) => setFilter(v as "all" | AlertType)}>
            <TabsList className="mb-6">
              <TabsTrigger value="all">Todas ({alerts?.length || 0})</TabsTrigger>
              <TabsTrigger value="critical">
                Críticas ({alertsByType.critical.length})
              </TabsTrigger>
              <TabsTrigger value="warning">
                Advertencias ({alertsByType.warning.length})
              </TabsTrigger>
              <TabsTrigger value="info">
                Informativas ({alertsByType.info.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={filter} className="space-y-3">
              {filteredAlerts.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">✅</div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    No hay alertas
                  </h3>
                  <p className="text-slate-600">
                    {filter === "all"
                      ? "Todos los sistemas están funcionando correctamente"
                      : `No hay alertas de tipo ${ALERT_TYPES[filter as AlertType].label.toLowerCase()}`}
                  </p>
                </div>
              ) : (
                filteredAlerts.map((alert) => {
                  const typeInfo = ALERT_TYPES[alert.type as AlertType];
                  const eventLabel =
                    EVENT_TYPES[alert.eventType as keyof typeof EVENT_TYPES] ||
                    alert.eventType;

                  return (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-lg border-l-4 ${typeInfo.bgColor} ${typeInfo.borderColor} cursor-pointer hover:shadow-md transition-shadow`}
                      onClick={() => setSelectedAlert(alert)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-2xl">{typeInfo.icon}</span>
                            <h3 className="font-bold text-slate-900">
                              {alert.title}
                            </h3>
                            {!alert.isRead && (
                              <Badge className="bg-blue-600 text-white ml-auto">
                                NUEVA
                              </Badge>
                            )}
                          </div>

                          <p className="text-sm text-slate-700 mb-2">
                            {alert.description}
                          </p>

                          <div className="text-xs text-slate-600 space-y-1">
                            <div>
                              <span className="font-semibold">Tipo de evento:</span>{" "}
                              {eventLabel}
                            </div>
                            {alert.patientId && (
                              <div>
                                <span className="font-semibold">Paciente ID:</span>{" "}
                                {alert.patientId}
                              </div>
                            )}
                            {alert.cameraId && (
                              <div>
                                <span className="font-semibold">Cámara:</span>{" "}
                                {alert.cameraId}
                              </div>
                            )}
                            <div>
                              <span className="font-semibold">Hora:</span>{" "}
                              {new Date(alert.createdAt).toLocaleString()}
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2 ml-4">
                          {!alert.isRead && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkAsRead(alert.id);
                              }}
                            >
                              Marcar leída
                            </Button>
                          )}
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700 text-white"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleResolve(alert.id);
                            }}
                          >
                            Resolver
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </VitaLinkLayout>
  );
}
