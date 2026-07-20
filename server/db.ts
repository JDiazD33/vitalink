import { asc, eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  patients,
  doctors,
  vitalSigns,
  alerts,
  cameraStatus,
  cameraEvents,
  kioskSessions,
  systemConfig,
  auditLog,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;
let _dbConnFailed = false;

/**
 * Lazily create the drizzle instance so local tooling can run without a DB.
 * Reattempts connection if a previous attempt failed (e.g. DATABASE_URL was
 * not yet available on the first call, or the DB was unreachable).
 */
export async function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return null;
  }
  if (_db && !_dbConnFailed) {
    return _db;
  }
  try {
    _db = drizzle(url);
    _dbConnFailed = false;
  } catch (error) {
    console.warn("[Database] Failed to connect:", error);
    _db = null;
    _dbConnFailed = true;
  }
  return _db;
}

/**
 * Reset the cached connection so the next getDb() call re-tries.
 */
export function resetDbConnection() {
  _db = null;
  _dbConnFailed = false;
}

/**
 * User operations
 */
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    // Always bump lastSignedIn on duplicate update so a re-login is reflected
    // even when no other fields changed (avoids empty updateSet edge case).
    updateSet.lastSignedIn = new Date();

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Patient operations
 */
export async function createPatient(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(patients).values(data);
  return { insertId: (result as any)[0]?.insertId || 0 };
}

export async function getPatientById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(patients)
    .where(eq(patients.id, id))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getPatientsByTriageLevel(level: string) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(patients)
    .where(
      and(
        eq(patients.triageLevel, level as any),
        eq(patients.status, "waiting")
      )
    )
    .orderBy(asc(patients.arrivalTime));
}

export async function getAllPatients(limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(patients)
    .orderBy(desc(patients.arrivalTime))
    .limit(limit)
    .offset(offset);
}

export type PatientFilter = {
  field: "triageLevel" | "status";
  value: string;
};

export async function getPatientsPage(opts: {
  limit: number;
  offset: number;
  filters?: PatientFilter[];
}) {
  const db = await getDb();
  if (!db) return [];

  const where = buildPatientFilter(opts.filters ?? []);
  const baseQuery = db
    .select()
    .from(patients)
    .orderBy(desc(patients.arrivalTime))
    .limit(opts.limit)
    .offset(opts.offset);

  return where
    ? await baseQuery.where(where)
    : await baseQuery;
}

export async function countPatients(filters: PatientFilter[] = []) {
  const db = await getDb();
  if (!db) return 0;

  const where = buildPatientFilter(filters);
  const result = await db
    .select({ total: sql`COUNT(*)` })
    .from(patients)
    .where(where ?? sql`1=1`);
  return Number(result[0]?.total ?? 0);
}

function buildPatientFilter(filters: PatientFilter[]) {
  if (filters.length === 0) return undefined;
  const conds = filters.map((f) =>
    f.field === "triageLevel"
      ? eq(patients.triageLevel, f.value as any)
      : eq(patients.status, f.value as any)
  );
  return conds.length === 1 ? conds[0] : and(...conds);
}

export async function updatePatient(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(patients).set(data).where(eq(patients.id, id));
}

export async function deletePatient(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(patients).where(eq(patients.id, id));
}

/**
 * Doctor operations
 */
export async function getDoctorById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(doctors)
    .where(eq(doctors.id, id))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getAllDoctors() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(doctors).orderBy(desc(doctors.updatedAt));
}

export async function updateDoctorStatus(id: number, status: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(doctors)
    .set({ status: status as any })
    .where(eq(doctors.id, id));
}

/**
 * Vital signs operations
 */
export async function createVitalSigns(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(vitalSigns).values(data);
  return { insertId: (result as any)[0]?.insertId || 0 };
}

export async function getLatestVitalSigns(patientId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(vitalSigns)
    .where(eq(vitalSigns.patientId, patientId))
    .orderBy(desc(vitalSigns.recordedAt))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Alert operations
 */
export async function createAlert(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(alerts).values(data);
  return { insertId: (result as any)[0]?.insertId || 0 };
}

export async function getUnreadAlerts() {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(alerts)
    .where(eq(alerts.isRead, false))
    .orderBy(desc(alerts.createdAt));
}

export async function markAlertAsRead(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(alerts)
    .set({ isRead: true })
    .where(eq(alerts.id, id));
}

export async function resolveAlert(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(alerts)
    .set({ isResolved: true, resolvedAt: new Date() })
    .where(eq(alerts.id, id));
}

/**
 * Camera operations
 */
export async function getCameraStatus(cameraId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(cameraStatus)
    .where(eq(cameraStatus.cameraId, cameraId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getAllCameraStatus() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(cameraStatus);
}

export async function updateCameraStatus(cameraId: string, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(cameraStatus)
    .set(data)
    .where(eq(cameraStatus.cameraId, cameraId));
}

export async function createCameraEvent(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(cameraEvents).values(data);
  return { insertId: (result as any)[0]?.insertId || 0 };
}

export async function getRecentCameraEvents(limit = 20) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(cameraEvents)
    .orderBy(desc(cameraEvents.createdAt))
    .limit(limit);
}

/**
 * Kiosk operations
 */
export async function createKioskSession(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(kioskSessions).values(data);
  return { insertId: (result as any)[0]?.insertId || 0 };
}

export async function getKioskSession(sessionId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(kioskSessions)
    .where(eq(kioskSessions.sessionId, sessionId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function updateKioskSession(sessionId: string, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(kioskSessions)
    .set(data)
    .where(eq(kioskSessions.sessionId, sessionId));
}

/**
 * System config operations
 */
export async function getSystemConfig(key: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(systemConfig)
    .where(eq(systemConfig.key, key))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function setSystemConfig(key: string, value: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .insert(systemConfig)
    .values({ key, value })
    .onDuplicateKeyUpdate({ set: { value } });
}

/**
 * Audit log operations
 */
export async function logAuditEvent(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(auditLog).values(data);
}

/**
 * Analytics operations
 */
export async function getPatientStats() {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select({
      total: sql`COUNT(*) as total`,
      waiting: sql`SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting`,
      attending: sql`SUM(CASE WHEN status = 'attending' THEN 1 ELSE 0 END) as attending`,
      critical: sql`SUM(CASE WHEN triageLevel = 'I' THEN 1 ELSE 0 END) as critical`,
    })
    .from(patients);

  return result[0];
}

export async function getAverageWaitTime() {
  const db = await getDb();
  if (!db) return 0;

  const result = await db
    .select({
      avgWaitTime: sql`AVG(TIMESTAMPDIFF(MINUTE, arrivalTime, NOW())) as avgWaitTime`,
    })
    .from(patients)
    .where(eq(patients.status, "waiting"));

  return result[0]?.avgWaitTime || 0;
}

export async function getTriageLevelDistribution() {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      level: patients.triageLevel,
      count: sql`COUNT(*) as count`,
    })
    .from(patients)
    .groupBy(patients.triageLevel);
}
