import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import VitaLinkLayout from "@/layouts/VitaLinkLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus } from "lucide-react";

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

export default function Patients() {
  const [searchTerm, setSearchTerm] = useState("");
  const [triageFilter, setTriageFilter] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    documentId: "",
    age: "",
    gender: "M",
    reason: "",
  });

  // Fetch patients
  const { data: patientsList, refetch } = trpc.patients.list.useQuery({
    limit: 100,
    offset: 0,
  });

  // Mutations
  const createPatientMutation = trpc.patients.create.useMutation({
    onSuccess: () => {
      toast.success("Paciente registrado exitosamente");
      setFormData({
        firstName: "",
        lastName: "",
        documentId: "",
        age: "",
        gender: "M",
        reason: "",
      });
      setIsDialogOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Error al registrar paciente");
    },
  });

  const deletePatientMutation = trpc.patients.delete.useMutation({
    onSuccess: () => {
      toast.success("Paciente eliminado");
      refetch();
    },
  });

  const handleCreatePatient = async () => {
    if (
      !formData.firstName ||
      !formData.lastName ||
      !formData.documentId ||
      !formData.age ||
      !formData.reason
    ) {
      toast.error("Por favor, completa todos los campos");
      return;
    }

    createPatientMutation.mutate({
      firstName: formData.firstName,
      lastName: formData.lastName,
      documentId: formData.documentId,
      age: parseInt(formData.age),
      gender: formData.gender as "M" | "F" | "O",
      reason: formData.reason,
    });
  };

  const handleDeletePatient = (patientId: number) => {
    if (confirm("¿Estás seguro de que deseas eliminar este paciente?")) {
      deletePatientMutation.mutate(patientId);
    }
  };

  // Filter patients
  const filteredPatients = (patientsList?.data || []).filter((p: any) => {
    const matchesSearch =
      p.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.documentId.includes(searchTerm);

    const matchesTriage = !triageFilter || p.triageLevel === triageFilter;

    return matchesSearch && matchesTriage;
  });

  return (
    <VitaLinkLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-slate-900">Gestión de Pacientes</h1>
          <Button
            onClick={() => setIsDialogOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nuevo Paciente
          </Button>
        </div>

        {/* Filters */}
        <Card className="p-4 flex gap-4 items-end">
          <div className="flex-1">
            <label className="text-sm font-semibold text-slate-700 mb-2 block">
              Buscar
            </label>
            <Input
              placeholder="Nombre, apellido o documento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-700 mb-2 block">
              Filtrar por Triage
            </label>
            <select
              value={triageFilter}
              onChange={(e) => setTriageFilter(e.target.value)}
              className="border border-slate-300 rounded px-3 py-2"
            >
              <option value="">Todos</option>
              <option value="I">I - Emergencia</option>
              <option value="II">II - Urgencia</option>
              <option value="III">III - Semiurgencia</option>
              <option value="IV">IV - No urgencia</option>
            </select>
          </div>
        </Card>

        {/* Patients Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-100 border-b">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold">Paciente</th>
                  <th className="px-6 py-3 text-left font-semibold">Documento</th>
                  <th className="px-6 py-3 text-left font-semibold">Edad</th>
                  <th className="px-6 py-3 text-left font-semibold">Triage</th>
                  <th className="px-6 py-3 text-left font-semibold">Estado</th>
                  <th className="px-6 py-3 text-left font-semibold">Motivo</th>
                  <th className="px-6 py-3 text-left font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((patient: any) => (
                  <tr key={patient.id} className="border-b hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium">
                      {patient.firstName} {patient.lastName}
                    </td>
                    <td className="px-6 py-4">{patient.documentId}</td>
                    <td className="px-6 py-4">{patient.age}</td>
                    <td className="px-6 py-4">
                      <Badge
                        style={{
                          backgroundColor:
                            TRIAGE_COLORS[
                              patient.triageLevel as keyof typeof TRIAGE_COLORS
                            ],
                          color: "white",
                        }}
                      >
                        {patient.triageLevel} -{" "}
                        {TRIAGE_LABELS[patient.triageLevel as keyof typeof TRIAGE_LABELS]}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 capitalize">
                      <Badge variant="outline">{patient.status}</Badge>
                    </td>
                    <td className="px-6 py-4 text-slate-600 truncate">
                      {patient.reason}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          Ver
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeletePatient(patient.id)}
                        >
                          Eliminar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredPatients.length === 0 && (
            <div className="p-12 text-center">
              <div className="text-6xl mb-4">👥</div>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">
                No hay pacientes
              </h3>
              <p className="text-slate-600">
                {searchTerm || triageFilter
                  ? "No se encontraron pacientes con los criterios seleccionados"
                  : "Comienza agregando pacientes al sistema"}
              </p>
            </div>
          )}
        </Card>

        {/* Create Patient Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Registrar Nuevo Paciente</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-1 block">
                    Nombre
                  </label>
                  <Input
                    placeholder="Nombre"
                    value={formData.firstName}
                    onChange={(e) =>
                      setFormData({ ...formData, firstName: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-1 block">
                    Apellido
                  </label>
                  <Input
                    placeholder="Apellido"
                    value={formData.lastName}
                    onChange={(e) =>
                      setFormData({ ...formData, lastName: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-1 block">
                    Documento
                  </label>
                  <Input
                    placeholder="DNI/Pasaporte"
                    value={formData.documentId}
                    onChange={(e) =>
                      setFormData({ ...formData, documentId: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-1 block">
                    Edad
                  </label>
                  <Input
                    type="number"
                    placeholder="Edad"
                    value={formData.age}
                    onChange={(e) =>
                      setFormData({ ...formData, age: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 mb-1 block">
                  Género
                </label>
                <select
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded px-3 py-2"
                >
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                  <option value="O">Otro</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 mb-1 block">
                  Motivo de Consulta
                </label>
                <textarea
                  placeholder="Describe el motivo de la consulta..."
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData({ ...formData, reason: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded px-3 py-2 h-24"
                />
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleCreatePatient}
                  disabled={createPatientMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {createPatientMutation.isPending ? "Registrando..." : "Registrar"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </VitaLinkLayout>
  );
}
