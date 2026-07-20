import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import VitaLinkLayout from "@/layouts/VitaLinkLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { Patient } from "@shared/types";

const TRIAGE_COLORS = {
  I: "#dc2626",
  II: "#ea580c",
  III: "#eab308",
  IV: "#16a34a",
};

const TRIAGE_LABELS = {
  I: "Emergencia",
  II: "Urgencia",
  III: "Semiurgencia",
  IV: "No urgencia",
};

type PatientStats = {
  total: number | string | null;
  waiting: number | string | null;
  attending: number | string | null;
  critical: number | string | null;
};

type TriageDistItem = { level: keyof typeof TRIAGE_LABELS; count: number | string };

export default function Dashboard() {
  const { user } = useAuth();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch data
  const { data: stats } = trpc.patients.getStats.useQuery();
  const { data: avgWaitTime } = trpc.patients.getAverageWaitTime.useQuery();
  const { data: triageDistribution } = trpc.patients.getTriageDistribution.useQuery();
  const { data: patientsList } = trpc.patients.list.useQuery({
    limit: 50,
    offset: 0,
  });

  const statsData = (stats ?? null) as PatientStats | null;
  const avgWaitTimeValue = (avgWaitTime ?? 0) as number | string;
  const triageData = (triageDistribution ?? []) as TriageDistItem[];

  // Mutations
  const updatePatientMutation = trpc.patients.update.useMutation({
    onSuccess: () => {
      toast.success("Paciente actualizado");
    },
  });

  const createAlertMutation = trpc.alerts.create.useMutation({
    onSuccess: () => {
      toast.success("Alerta enviada al médico");
    },
  });

  // Filter patients (handled inline in render)

  // Prepare chart data
  const chartData = triageData.map((item) => ({
    name: TRIAGE_LABELS[item.level] ?? item.level,
    value: Number(item.count) || 0,
    level: item.level,
  }));

  const handleAttendPatient = (patientId: number) => {
    updatePatientMutation.mutate({
      id: patientId,
      status: "attending",
      assignedDoctor: user?.id || 0,
    });
  };

  const handleNotifyDoctor = (patientId: number) => {
    createAlertMutation.mutate({
      patientId,
      type: "critical",
      title: "Paciente requiere atención",
      description: "El paciente ha sido marcado como prioritario",
      eventType: "other",
    });
  };

  const handleChangePriority = (patientId: number, newLevel: string) => {
    updatePatientMutation.mutate({
      id: patientId,
      triageLevel: newLevel as "I" | "II" | "III" | "IV",
    });
  };

  const handleDischarge = (patientId: number) => {
    updatePatientMutation.mutate({
      id: patientId,
      status: "discharged",
    });
  };

  return (
    <VitaLinkLayout>
      <div className="p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-4">
          <Card className="p-6 bg-gradient-to-br from-red-50 to-red-100 border-red-200">
            <div className="text-sm font-semibold text-red-700 uppercase tracking-wide">
              Casos Críticos
            </div>
            <div className="text-4xl font-bold text-red-600 mt-2">
              {statsData?.critical || 0}
            </div>
            <div className="text-xs text-red-600 mt-2">Nivel I (Emergencia)</div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <div className="text-sm font-semibold text-blue-700 uppercase tracking-wide">
              Total Pacientes
            </div>
            <div className="text-4xl font-bold text-blue-600 mt-2">
              {statsData?.total || 0}
            </div>
            <div className="text-xs text-blue-600 mt-2">En espera y atendiendo</div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <div className="text-sm font-semibold text-orange-700 uppercase tracking-wide">
              Tiempo Promedio
            </div>
            <div className="text-4xl font-bold text-orange-600 mt-2">
              {Math.round(Number(avgWaitTimeValue) || 0)} min
            </div>
            <div className="text-xs text-orange-600 mt-2">Tiempo de espera</div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <div className="text-sm font-semibold text-green-700 uppercase tracking-wide">
              Camas Disponibles
            </div>
            <div className="text-4xl font-bold text-green-600 mt-2">8</div>
            <div className="text-xs text-green-600 mt-2">De 20 disponibles</div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="p-6 col-span-2">
            <h3 className="text-lg font-semibold mb-4">Distribución por Triage</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={`cell-${entry.level}`}
                      fill={TRIAGE_COLORS[entry.level]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Leyenda Triage</h3>
            <div className="space-y-3">
              {Object.entries(TRIAGE_LABELS).map(([level, label]) => (
                <div key={level} className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{
                      backgroundColor:
                        TRIAGE_COLORS[level as keyof typeof TRIAGE_COLORS],
                    }}
                  ></div>
                  <span className="text-sm font-medium">
                    {level}: {label}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Patients List */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Cola de Pacientes</h3>
            <Input
              placeholder="Buscar por nombre o documento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-100 border-b">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Paciente</th>
                  <th className="px-4 py-3 text-left font-semibold">Documento</th>
                  <th className="px-4 py-3 text-left font-semibold">Edad</th>
                  <th className="px-4 py-3 text-left font-semibold">Triage</th>
                  <th className="px-4 py-3 text-left font-semibold">Estado</th>
                  <th className="px-4 py-3 text-left font-semibold">Tiempo Espera</th>
                  <th className="px-4 py-3 text-left font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {(patientsList?.data ?? []).map((patient) => {
                  if (
                    !patient.firstName.toLowerCase().includes(searchTerm.toLowerCase()) &&
                    !patient.lastName.toLowerCase().includes(searchTerm.toLowerCase()) &&
                    !patient.documentId.includes(searchTerm)
                  ) {
                    return null;
                  }
                  const waitTime = Math.round(
                    (Date.now() - new Date(patient.arrivalTime).getTime()) / 60000
                  );
                  return (
                    <tr key={patient.id} className="border-b hover:bg-slate-50" style={{ display: "table-row" }}>
                      <td className="px-4 py-3 font-medium">
                        {patient.firstName} {patient.lastName}
                      </td>
                      <td className="px-4 py-3">{patient.documentId}</td>
                      <td className="px-4 py-3">{patient.age}</td>
                      <td className="px-4 py-3">
                        <Badge
                          style={{
                            backgroundColor:
                              TRIAGE_COLORS[
                                patient.triageLevel as keyof typeof TRIAGE_COLORS
                              ],
                            color: "white",
                          }}
                        >
                          {patient.triageLevel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 capitalize">{patient.status}</td>
                      <td className="px-4 py-3">{waitTime} min</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAttendPatient(patient.id)}
                            disabled={patient.status === "attending"}
                          >
                            Atender
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleNotifyDoctor(patient.id)}
                          >
                            Notificar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDischarge(patient.id)}
                          >
                            Alta
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                }).filter(Boolean)}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </VitaLinkLayout>
  );
}
