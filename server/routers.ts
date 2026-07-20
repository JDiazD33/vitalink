import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

/**
 * Role-based procedure for admin-only operations
 */
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

/**
 * Role-based procedure for doctor operations
 */
const doctorProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!["admin", "doctor"].includes(ctx.user.role)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Doctor access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,

  /**
   * Authentication routes
   */
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  /**
   * Patient management routes
   */
  patients: router({
    list: doctorProcedure.input(
      z.object({
        limit: z.number().default(50),
        offset: z.number().default(0),
        triageLevel: z.string().optional(),
        status: z.string().optional(),
      })
    ).query(async ({ input }) => {
      const conditions: Array<{ field: "triageLevel" | "status"; value: string }> = [];
      if (input.triageLevel) conditions.push({ field: "triageLevel", value: input.triageLevel });
      if (input.status) conditions.push({ field: "status", value: input.status });

      const [data, total] = await Promise.all([
        db.getPatientsPage({
          limit: input.limit,
          offset: input.offset,
          filters: conditions,
        }),
        db.countPatients(conditions),
      ]);

      return { data, total };
    }),

    getById: doctorProcedure.input(z.number()).query(async ({ input }) => {
      return await db.getPatientById(input);
    }),

    create: doctorProcedure.input(
      z.object({
        firstName: z.string(),
        lastName: z.string(),
        documentId: z.string(),
        age: z.number(),
        gender: z.enum(["M", "F", "O"]),
        reason: z.string(),
        triageLevel: z.enum(["I", "II", "III", "IV"]).optional(),
      })
    ).mutation(async ({ input }) => {
      try {
        const result = await db.createPatient({
          ...input,
          triageLevel: input.triageLevel || "IV",
          status: "waiting",
        });
        return { success: true, patientId: result.insertId };
      } catch (error: any) {
        if (error.code === "ER_DUP_ENTRY") {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Patient with this document ID already exists",
          });
        }
        throw error;
      }
    }),

    update: doctorProcedure.input(
      z.object({
        id: z.number(),
        triageLevel: z.enum(["I", "II", "III", "IV"]).optional(),
        status: z.enum(["waiting", "attending", "discharged", "admitted"]).optional(),
        assignedDoctor: z.number().optional(),
        notes: z.string().optional(),
      })
    ).mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updatePatient(id, data);
      return { success: true };
    }),

    delete: adminProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.deletePatient(input);
      return { success: true };
    }),

    getStats: doctorProcedure.query(async () => {
      return await db.getPatientStats();
    }),

    getAverageWaitTime: doctorProcedure.query(async () => {
      return await db.getAverageWaitTime();
    }),

    getTriageDistribution: doctorProcedure.query(async () => {
      return await db.getTriageLevelDistribution();
    }),
  }),

  /**
   * Doctor management routes
   */
  doctors: router({
    list: doctorProcedure.query(async () => {
      return await db.getAllDoctors();
    }),

    getById: doctorProcedure.input(z.number()).query(async ({ input }) => {
      return await db.getDoctorById(input);
    }),

    updateStatus: doctorProcedure.input(
      z.object({
        id: z.number(),
        status: z.enum(["available", "busy", "break", "round"]),
      })
    ).mutation(async ({ input }) => {
      await db.updateDoctorStatus(input.id, input.status);
      return { success: true };
    }),
  }),

  /**
   * Vital signs routes
   */
  vitals: router({
    create: doctorProcedure.input(
      z.object({
        patientId: z.number(),
        heartRate: z.number().optional(),
        spO2: z.number().optional(),
        systolicBP: z.number().optional(),
        diastolicBP: z.number().optional(),
        respiratoryRate: z.number().optional(),
        temperature: z.number().optional(),
        consciousnessLevel: z.enum(["alert", "verbal", "pain", "unresponsive"]).optional(),
      })
    ).mutation(async ({ input }) => {
      await db.createVitalSigns(input);
      return { success: true };
    }),

    getLatest: doctorProcedure.input(z.number()).query(async ({ input }) => {
      return await db.getLatestVitalSigns(input);
    }),
  }),

  /**
   * Alerts routes
   */
  alerts: router({
    getUnread: doctorProcedure.query(async () => {
      return await db.getUnreadAlerts();
    }),

    markAsRead: doctorProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.markAlertAsRead(input);
      return { success: true };
    }),

    resolve: doctorProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.resolveAlert(input);
      return { success: true };
    }),

    create: protectedProcedure.input(
      z.object({
        patientId: z.number().optional(),
        cameraId: z.string().optional(),
        type: z.enum(["critical", "warning", "info"]),
        title: z.string(),
        description: z.string().optional(),
        eventType: z.enum([
          "fall",
          "immobility",
          "eye_closure",
          "unconsciousness",
          "movement",
          "max_wait_time",
          "vital_abnormal",
          "other",
        ]),
      })
    ).mutation(async ({ input }) => {
      await db.createAlert(input);
      return { success: true };
    }),
  }),

  /**
   * Camera routes
   */
  cameras: router({
    getStatus: publicProcedure.query(async () => {
      return await db.getAllCameraStatus();
    }),

    getStatusById: publicProcedure.input(z.string()).query(async ({ input }) => {
      return await db.getCameraStatus(input);
    }),

    updateStatus: protectedProcedure.input(
      z.object({
        cameraId: z.string(),
        isOnline: z.boolean().optional(),
        personCount: z.number().optional(),
      })
    ).mutation(async ({ input }) => {
      const { cameraId, ...data } = input;
      await db.updateCameraStatus(cameraId, {
        ...data,
        lastHeartbeat: new Date(),
      });
      return { success: true };
    }),

    getRecentEvents: doctorProcedure.input(z.number().default(20)).query(async ({ input }) => {
      return await db.getRecentCameraEvents(input);
    }),

    createEvent: protectedProcedure.input(
      z.object({
        cameraId: z.string(),
        eventType: z.enum(["fall", "immobility", "eye_closure", "unconsciousness", "movement", "normal"]),
        severity: z.enum(["low", "medium", "high", "critical"]).optional(),
        personDetected: z.number().optional(),
        confidence: z.number().optional(),
      })
    ).mutation(async ({ input }) => {
      const event = await db.createCameraEvent({
        ...input,
        severity: input.severity || "low",
        personDetected: input.personDetected || 0,
        confidence: input.confidence || 0,
      });

      // Auto-create alert for critical events
      if (input.severity === "critical" || input.eventType === "fall") {
        await db.createAlert({
          cameraId: input.cameraId,
          type: "critical",
          title: `Critical Event: ${input.eventType}`,
          description: `Camera ${input.cameraId} detected ${input.eventType}`,
          eventType: input.eventType,
        });
      }

      return { success: true, eventId: event.insertId };
    }),
  }),

  /**
   * Kiosk routes
   */
  kiosk: router({
    startSession: publicProcedure.input(z.object({})).mutation(async () => {
      const sessionId = `kiosk_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await db.createKioskSession({
        sessionId,
        step: 1,
        status: "active",
      });
      return { sessionId };
    }),

    getSession: publicProcedure.input(z.string()).query(async ({ input }) => {
      return await db.getKioskSession(input);
    }),

    updateSession: publicProcedure.input(
      z.object({
        sessionId: z.string(),
        step: z.number().optional(),
        physiologicalData: z.any().optional(),
        triageResult: z.enum(["I", "II", "III", "IV"]).optional(),
        status: z.enum(["active", "completed", "abandoned"]).optional(),
      })
    ).mutation(async ({ input }) => {
      const { sessionId, ...data } = input;
      await db.updateKioskSession(sessionId, {
        ...data,
        completedAt: data.status === "completed" ? new Date() : undefined,
      });
      return { success: true };
    }),

    completeSession: publicProcedure.input(
      z.object({
        sessionId: z.string(),
        firstName: z.string(),
        lastName: z.string(),
        documentId: z.string(),
        age: z.number(),
        gender: z.enum(["M", "F", "O"]),
        triageResult: z.enum(["I", "II", "III", "IV"]),
        physiologicalData: z.any(),
      })
    ).mutation(async ({ input }) => {
      try {
        // Create patient
        const patientResult = await db.createPatient({
          firstName: input.firstName,
          lastName: input.lastName,
          documentId: input.documentId,
          age: input.age,
          gender: input.gender,
          triageLevel: input.triageResult,
          status: "waiting",
          reason: "Self-service kiosk registration",
        });

        // Create vital signs
        if (input.physiologicalData) {
          await db.createVitalSigns({
            patientId: patientResult.insertId,
            heartRate: input.physiologicalData.heartRate,
            spO2: input.physiologicalData.spO2,
            systolicBP: input.physiologicalData.systolicBP,
            diastolicBP: input.physiologicalData.diastolicBP,
            respiratoryRate: input.physiologicalData.respiratoryRate,
            temperature: input.physiologicalData.temperature,
            consciousnessLevel: "alert",
          });
        }

        // Update kiosk session
        await db.updateKioskSession(input.sessionId, {
          patientId: patientResult.insertId,
          triageResult: input.triageResult,
          status: "completed",
          completedAt: new Date(),
        });

        return { success: true, patientId: patientResult.insertId };
      } catch (error: any) {
        if (error.code === "ER_DUP_ENTRY") {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Patient with this document ID already exists",
          });
        }
        throw error;
      }
    }),
  }),
});

export type AppRouter = typeof appRouter;
