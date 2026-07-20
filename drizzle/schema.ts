import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  json,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extended with role-based access control for VitaLink.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["admin", "doctor", "kiosk", "camera_1", "camera_2", "camera_3", "camera_4"]).default("doctor").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Doctors table - Medical staff management
 */
export const doctors = mysqlTable("doctors", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  specialization: varchar("specialization", { length: 100 }).notNull(),
  status: mysqlEnum("status", ["available", "busy", "break", "round"]).default("available").notNull(),
  patientsAssigned: int("patientsAssigned").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Doctor = typeof doctors.$inferSelect;
export type InsertDoctor = typeof doctors.$inferInsert;

/**
 * Patients table - Core patient information
 */
export const patients = mysqlTable("patients", {
  id: int("id").autoincrement().primaryKey(),
  firstName: varchar("firstName", { length: 100 }).notNull(),
  lastName: varchar("lastName", { length: 100 }).notNull(),
  documentId: varchar("documentId", { length: 20 }).notNull().unique(),
  age: int("age").notNull(),
  gender: mysqlEnum("gender", ["M", "F", "O"]).notNull(),
  triageLevel: mysqlEnum("triageLevel", ["I", "II", "III", "IV"]).default("IV").notNull(),
  status: mysqlEnum("status", ["waiting", "attending", "discharged", "admitted"]).default("waiting").notNull(),
  arrivalTime: timestamp("arrivalTime").defaultNow().notNull(),
  assignedDoctor: int("assignedDoctor"),
  reason: text("reason"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Patient = typeof patients.$inferSelect;
export type InsertPatient = typeof patients.$inferInsert;

/**
 * Vital signs table - Physiological measurements
 */
export const vitalSigns = mysqlTable("vital_signs", {
  id: int("id").autoincrement().primaryKey(),
  patientId: int("patientId").notNull(),
  heartRate: int("heartRate"),
  spO2: decimal("spO2", { precision: 5, scale: 2 }),
  systolicBP: int("systolicBP"),
  diastolicBP: int("diastolicBP"),
  respiratoryRate: int("respiratoryRate"),
  temperature: decimal("temperature", { precision: 5, scale: 2 }),
  consciousnessLevel: mysqlEnum("consciousnessLevel", ["alert", "verbal", "pain", "unresponsive"]).default("alert"),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type VitalSign = typeof vitalSigns.$inferSelect;
export type InsertVitalSign = typeof vitalSigns.$inferInsert;

/**
 * Alerts table - Critical events and notifications
 */
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  patientId: int("patientId"),
  cameraId: varchar("cameraId", { length: 20 }),
  type: mysqlEnum("type", ["critical", "warning", "info"]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  eventType: mysqlEnum("eventType", ["fall", "immobility", "eye_closure", "unconsciousness", "movement", "max_wait_time", "vital_abnormal", "other"]).notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  isResolved: boolean("isResolved").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  resolvedAt: timestamp("resolvedAt"),
});

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

/**
 * Camera events table - AI detection events
 */
export const cameraEvents = mysqlTable("camera_events", {
  id: int("id").autoincrement().primaryKey(),
  cameraId: varchar("cameraId", { length: 20 }).notNull(),
  eventType: mysqlEnum("eventType", ["fall", "immobility", "eye_closure", "unconsciousness", "movement", "normal"]).notNull(),
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).default("low").notNull(),
  personDetected: int("personDetected").default(0).notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 2 }).default("0.00"),
  metadata: json("metadata"),
  isProcessed: boolean("isProcessed").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CameraEvent = typeof cameraEvents.$inferSelect;
export type InsertCameraEvent = typeof cameraEvents.$inferInsert;

/**
 * Camera status table - Real-time camera monitoring
 */
export const cameraStatus = mysqlTable("camera_status", {
  id: int("id").autoincrement().primaryKey(),
  cameraId: varchar("cameraId", { length: 20 }).notNull().unique(),
  isActive: boolean("isActive").default(true).notNull(),
  isOnline: boolean("isOnline").default(false).notNull(),
  lastHeartbeat: timestamp("lastHeartbeat"),
  personCount: int("personCount").default(0).notNull(),
  lastAlert: timestamp("lastAlert"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CameraStatus = typeof cameraStatus.$inferSelect;
export type InsertCameraStatus = typeof cameraStatus.$inferInsert;

/**
 * Kiosk sessions table - Self-service registration tracking
 */
export const kioskSessions = mysqlTable("kiosk_sessions", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: varchar("sessionId", { length: 100 }).notNull().unique(),
  patientId: int("patientId"),
  step: int("step").default(1).notNull(),
  physiologicalData: json("physiologicalData"),
  triageResult: mysqlEnum("triageResult", ["I", "II", "III", "IV"]),
  status: mysqlEnum("status", ["active", "completed", "abandoned"]).default("active").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type KioskSession = typeof kioskSessions.$inferSelect;
export type InsertKioskSession = typeof kioskSessions.$inferInsert;

/**
 * System configuration table
 */
export const systemConfig = mysqlTable("system_config", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value"),
  description: text("description"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SystemConfig = typeof systemConfig.$inferSelect;
export type InsertSystemConfig = typeof systemConfig.$inferInsert;

/**
 * Audit log table - Track all important actions
 */
export const auditLog = mysqlTable("audit_log", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entityType", { length: 50 }).notNull(),
  entityId: int("entityId"),
  changes: json("changes"),
  ipAddress: varchar("ipAddress", { length: 45 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLog.$inferSelect;
export type InsertAuditLog = typeof auditLog.$inferInsert;
