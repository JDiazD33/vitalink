import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import VitaLinkLayout from "@/layouts/VitaLinkLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const STATUS_COLORS = {
  available: { label: "Disponible", color: "green", icon: "✅" },
  busy: { label: "Ocupado", color: "red", icon: "🔴" },
  break: { label: "Descanso", color: "yellow", icon: "☕" },
  round: { label: "Ronda", color: "blue", icon: "🚶" },
};

export default function Doctors() {
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);

  // Fetch doctors
  const { data: doctors, refetch } = trpc.doctors.list.useQuery();

  // Mutations
  const updateStatusMutation = trpc.doctors.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Estado actualizado");
      refetch();
    },
  });

  const handleStatusChange = (doctorId: number, newStatus: string) => {
    updateStatusMutation.mutate({
      id: doctorId,
      status: newStatus as "available" | "busy" | "break" | "round",
    });
  };

  return (
    <VitaLinkLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-slate-900">Gestión de Médicos</h1>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            Agregar Médico
          </Button>
        </div>

        {/* Doctors Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(doctors || []).map((doctor: any) => {
            const statusInfo = STATUS_COLORS[doctor.status as keyof typeof STATUS_COLORS];

            return (
              <Card
                key={doctor.id}
                className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setSelectedDoctor(doctor)}
              >
                {/* Doctor Avatar */}
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    {doctor.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-slate-900">{doctor.name}</h3>
                    <p className="text-sm text-slate-600">{doctor.specialization}</p>
                  </div>
                </div>

                {/* Status Badge */}
                <div className="mb-4">
                  <Badge
                    className={`bg-${statusInfo.color}-100 text-${statusInfo.color}-800 border border-${statusInfo.color}-300`}
                  >
                    {statusInfo.icon} {statusInfo.label}
                  </Badge>
                </div>

                {/* Info */}
                <div className="space-y-2 mb-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Pacientes asignados:</span>
                    <span className="font-semibold">{doctor.patientsAssigned}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Última actualización:</span>
                    <span className="text-xs text-slate-500">
                      {new Date(doctor.updatedAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                {/* Status Controls */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600 mb-2">
                    Cambiar estado:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(STATUS_COLORS).map(([status, info]) => (
                      <Button
                        key={status}
                        size="sm"
                        variant={doctor.status === status ? "default" : "outline"}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStatusChange(doctor.id, status);
                        }}
                        className={`text-xs ${
                          doctor.status === status
                            ? `bg-${info.color}-600 hover:bg-${info.color}-700 text-white`
                            : ""
                        }`}
                      >
                        {info.icon} {info.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Empty State */}
        {(!doctors || doctors.length === 0) && (
          <Card className="p-12 text-center">
            <div className="text-6xl mb-4">👨‍⚕️</div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              No hay médicos registrados
            </h3>
            <p className="text-slate-600 mb-6">
              Comienza agregando médicos al sistema
            </p>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              Agregar Primer Médico
            </Button>
          </Card>
        )}
      </div>
    </VitaLinkLayout>
  );
}
