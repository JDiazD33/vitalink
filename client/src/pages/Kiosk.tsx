import React, { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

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

export default function Kiosk() {
  const [sessionId, setSessionId] = useState<string>("");
  const [step, setStep] = useState(1);
  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);

  // Form data
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    documentId: "",
    age: "",
    gender: "M",
  });

  const [physiologicalData, setPhysiologicalData] = useState({
    heartRate: 0,
    spO2: 0,
    systolicBP: 0,
    diastolicBP: 0,
    respiratoryRate: 0,
    temperature: 0,
  });

  const [triageResult, setTriageResult] = useState<"I" | "II" | "III" | "IV" | null>(null);

  // Mutations
  const startSessionMutation = trpc.kiosk.startSession.useMutation();
  const completeSessionMutation = trpc.kiosk.completeSession.useMutation({
    onSuccess: () => {
      toast.success("¡Registro completado! Por favor, dirígete a recepción.");
      setTimeout(() => {
        resetKiosk();
      }, 2000);
    },
    onError: (error) => {
      toast.error(error.message || "Error al completar el registro");
    },
  });

  // Initialize session
  useEffect(() => {
    const initSession = async () => {
      const result = await startSessionMutation.mutateAsync({});
      setSessionId(result.sessionId);
    };
    initSession();
  }, []);

  // Timer for measuring
  useEffect(() => {
    if (!isProcessing) return;

    const interval = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
      setProgress((prev) => Math.min(prev + (100 / 90), 100));

      if (elapsedTime >= 89) {
        setIsProcessing(false);
        simulateVitals();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isProcessing, elapsedTime]);

  const simulateVitals = () => {
    // Simulate physiological measurements
    const vitals = {
      heartRate: Math.floor(Math.random() * 40) + 60,
      spO2: Math.floor(Math.random() * 5) + 95,
      systolicBP: Math.floor(Math.random() * 30) + 110,
      diastolicBP: Math.floor(Math.random() * 20) + 70,
      respiratoryRate: Math.floor(Math.random() * 10) + 12,
      temperature: Math.floor((Math.random() * 2 + 36.5) * 10) / 10,
    };

    setPhysiologicalData(vitals);

    // Calculate triage based on vitals
    const triage = calculateTriage(vitals);
    setTriageResult(triage);
    setStep(4);
  };

  const calculateTriage = (vitals: any): "I" | "II" | "III" | "IV" => {
    // Simple triage algorithm based on vital signs
    if (
      vitals.heartRate > 120 ||
      vitals.spO2 < 90 ||
      vitals.systolicBP > 180 ||
      vitals.temperature > 39
    ) {
      return "I";
    }
    if (
      vitals.heartRate > 100 ||
      vitals.spO2 < 94 ||
      vitals.systolicBP > 160 ||
      vitals.temperature > 38.5
    ) {
      return "II";
    }
    if (vitals.heartRate > 90 || vitals.spO2 < 95 || vitals.systolicBP > 140) {
      return "III";
    }
    return "IV";
  };

  const handleStartMeasurement = () => {
    setIsProcessing(true);
    setElapsedTime(0);
    setProgress(0);
  };

  const handleSubmit = async () => {
    if (!triageResult) {
      toast.error("Por favor, completa la medición");
      return;
    }

    try {
      await completeSessionMutation.mutateAsync({
        sessionId,
        firstName: formData.firstName,
        lastName: formData.lastName,
        documentId: formData.documentId,
        age: parseInt(formData.age),
        gender: formData.gender as "M" | "F" | "O",
        triageResult,
        physiologicalData,
      });
    } catch (error) {
      console.error(error);
    }
  };

  const resetKiosk = () => {
    setStep(1);
    setProgress(0);
    setElapsedTime(0);
    setFormData({
      firstName: "",
      lastName: "",
      documentId: "",
      age: "",
      gender: "M",
    });
    setPhysiologicalData({
      heartRate: 0,
      spO2: 0,
      systolicBP: 0,
      diastolicBP: 0,
      respiratoryRate: 0,
      temperature: 0,
    });
    setTriageResult(null);
    startSessionMutation.mutate({});
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-slate-800 border-slate-700 text-white">
        {/* Progress Bar */}
        <div className="px-8 pt-6">
          <div className="flex gap-2 mb-6">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-2 flex-1 rounded-full transition-all ${
                  s <= step ? "bg-cyan-500" : "bg-slate-600"
                }`}
              ></div>
            ))}
          </div>
        </div>

        <div className="px-8 py-8 space-y-6">
          {/* Step 1: Personal Information */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-cyan-400">Información Personal</h2>
              <p className="text-slate-300">Por favor, completa tus datos</p>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="Nombre"
                  value={formData.firstName}
                  onChange={(e) =>
                    setFormData({ ...formData, firstName: e.target.value })
                  }
                  className="bg-slate-700 border-slate-600 text-white"
                />
                <Input
                  placeholder="Apellido"
                  value={formData.lastName}
                  onChange={(e) =>
                    setFormData({ ...formData, lastName: e.target.value })
                  }
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="Documento de Identidad"
                  value={formData.documentId}
                  onChange={(e) =>
                    setFormData({ ...formData, documentId: e.target.value })
                  }
                  className="bg-slate-700 border-slate-600 text-white"
                />
                <Input
                  placeholder="Edad"
                  type="number"
                  value={formData.age}
                  onChange={(e) =>
                    setFormData({ ...formData, age: e.target.value })
                  }
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>

              <div>
                <label className="text-sm text-slate-300 mb-2 block">Género</label>
                <select
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value })
                  }
                  className="w-full bg-slate-700 border border-slate-600 text-white rounded px-3 py-2"
                >
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                  <option value="O">Otro</option>
                </select>
              </div>

              <Button
                onClick={() => {
                  if (
                    formData.firstName &&
                    formData.lastName &&
                    formData.documentId &&
                    formData.age
                  ) {
                    setStep(2);
                  } else {
                    toast.error("Por favor, completa todos los campos");
                  }
                }}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
              >
                Continuar
              </Button>
            </div>
          )}

          {/* Step 2: Reason */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-cyan-400">Motivo de Consulta</h2>
              <p className="text-slate-300">¿Cuál es el motivo de tu visita?</p>

              <textarea
                placeholder="Describe brevemente tu síntoma o problema..."
                className="w-full bg-slate-700 border border-slate-600 text-white rounded px-3 py-2 h-32"
              />

              <div className="flex gap-4">
                <Button
                  onClick={() => setStep(1)}
                  variant="outline"
                  className="flex-1"
                >
                  Atrás
                </Button>
                <Button
                  onClick={() => setStep(3)}
                  className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white"
                >
                  Continuar
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Vital Signs Measurement */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-cyan-400">Medición de Signos Vitales</h2>
              <p className="text-slate-300">Por favor, coloca tu dedo en el sensor</p>

              {!isProcessing && triageResult === null && (
                <Button
                  onClick={handleStartMeasurement}
                  className="w-full bg-cyan-600 hover:bg-cyan-700 text-white py-8 text-lg"
                >
                  Iniciar Medición
                </Button>
              )}

              {isProcessing && (
                <div className="space-y-4">
                  <div className="flex justify-center gap-1 h-16">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="flex-1 bg-cyan-500 rounded-t-lg"
                        style={{
                          animation: `wave 0.8s ease-in-out ${i * 0.15}s infinite`,
                          height: `${30 + Math.sin(i) * 20}%`,
                        }}
                      ></div>
                    ))}
                  </div>

                  <div className="text-center">
                    <div className="text-4xl font-bold text-cyan-400">
                      {elapsedTime}s / 90s
                    </div>
                    <p className="text-slate-300 text-sm mt-2">Analizando...</p>
                  </div>

                  <div className="w-full bg-slate-700 rounded-full h-2">
                    <div
                      className="bg-cyan-500 h-2 rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              <style>{`
                @keyframes wave {
                  0%, 100% { height: 30%; }
                  50% { height: 70%; }
                }
              `}</style>
            </div>
          )}

          {/* Step 4: Results */}
          {step === 4 && triageResult && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-cyan-400">Resultado de Clasificación</h2>

              <div
                className="p-6 rounded-lg text-center border-2"
                style={{
                  borderColor: TRIAGE_COLORS[triageResult],
                  backgroundColor: `${TRIAGE_COLORS[triageResult]}20`,
                }}
              >
                <div
                  className="text-5xl font-bold mb-2"
                  style={{ color: TRIAGE_COLORS[triageResult] }}
                >
                  {triageResult}
                </div>
                <div className="text-xl font-semibold text-white">
                  {TRIAGE_LABELS[triageResult]}
                </div>
                <p className="text-slate-300 text-sm mt-2">
                  Tu prioridad de atención ha sido determinada
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-700 p-4 rounded-lg">
                <div>
                  <div className="text-slate-400 text-sm">FC</div>
                  <div className="text-xl font-bold text-white">
                    {physiologicalData.heartRate} bpm
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-sm">SpO₂</div>
                  <div className="text-xl font-bold text-white">
                    {physiologicalData.spO2}%
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-sm">PA</div>
                  <div className="text-xl font-bold text-white">
                    {physiologicalData.systolicBP}/{physiologicalData.diastolicBP}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-sm">Temp</div>
                  <div className="text-xl font-bold text-white">
                    {physiologicalData.temperature}°C
                  </div>
                </div>
              </div>

              <Button
                onClick={handleSubmit}
                disabled={completeSessionMutation.isPending}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
              >
                {completeSessionMutation.isPending ? "Registrando..." : "Confirmar y Finalizar"}
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
