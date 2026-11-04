import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  date,
  boolean,
  index,
} from "drizzle-orm/mysql-core";
import { clinicalStatuses } from "../shared/clinical-status";

/**
 * Core user table backing auth flow.
 * Extended with role field for admin/public distinction.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  username: varchar("username", { length: 64 }).unique(),
  profilePhotoUrl: varchar("profilePhotoUrl", { length: 1024 }),
  avatarPreset: varchar("avatarPreset", { length: 32 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  accountType: mysqlEnum("accountType", ["puskesmas", "rs_fasyankes", "dinkes_operator"]).default("puskesmas").notNull(),
  organizationRole: mysqlEnum("organizationRole", ["dinkes_admin", "facility_admin", "facility_staff"]).default("facility_staff").notNull(),
  facilityKind: mysqlEnum("facilityKind", ["puskesmas", "fasyankes"]),
  facilityId: int("facilityId"),
  createdBy: int("createdBy"),
  isActive: boolean("isActive").default(true).notNull(),
  isApproved: boolean("isApproved").default(false).notNull(),
  isPrimaryAdmin: boolean("isPrimaryAdmin").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Alerts table for threshold-based notifications
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  regencyId: int("regencyId").notNull(),
  regencyName: varchar("regencyName", { length: 255 }).notNull(),
  thresholdCases: int("thresholdCases").notNull().default(50),
  isActive: boolean("isActive").default(true).notNull(),
  lastTriggeredAt: timestamp("lastTriggeredAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

// Notification history table
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  alertId: int("alertId").notNull(),
  regencyName: varchar("regencyName", { length: 255 }).notNull(),
  caseCount: int("caseCount").notNull(),
  threshold: int("threshold").notNull(),
  message: text("message"),
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

export const authAudit = mysqlTable("auth_audit", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  action: varchar("action", { length: 64 }).notNull(), // login_success, login_failed, logout, password_reset, password_change
  ipAddress: varchar("ipAddress", { length: 64 }),
  details: text("details"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuthAudit = typeof authAudit.$inferSelect;
export type InsertAuthAudit = typeof authAudit.$inferInsert;

/**
 * Shared login-throttling state. keyHash is an HMAC digest of a normalized
 * account/IP identifier; raw email addresses and IP addresses are not stored.
 */
export const loginRateLimits = mysqlTable("login_rate_limits", {
  id: int("id").autoincrement().primaryKey(),
  keyHash: varchar("keyHash", { length: 128 }).notNull().unique(),
  failedCount: int("failedCount").notNull().default(0),
  windowStartedAt: timestamp("windowStartedAt").notNull(),
  lockedUntil: timestamp("lockedUntil"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LoginRateLimit = typeof loginRateLimits.$inferSelect;
export type InsertLoginRateLimit = typeof loginRateLimits.$inferInsert;

/**
 * Indonesian provinces reference table.
 * Stores province name and geographic center coordinates.
 */
export const provinces = mysqlTable("provinces", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  code: varchar("code", { length: 10 }).notNull().unique(),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Province = typeof provinces.$inferSelect;
export type InsertProvince = typeof provinces.$inferInsert;

/**
 * Indonesian regencies/cities reference table.
 * Stores regency/city name, province reference, and coordinates.
 */
export const regencies = mysqlTable("regencies", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  code: varchar("code", { length: 10 }).notNull().unique(),
  provinceId: int("provinceId").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Regency = typeof regencies.$inferSelect;
export type InsertRegency = typeof regencies.$inferInsert;

/**
 * Government primary-care facilities used as the reporting catchment reference.
 */
export const puskesmas = mysqlTable("puskesmas", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address"),
  phone: varchar("phone", { length: 20 }),
  regencyId: int("regencyId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Puskesmas = typeof puskesmas.$inferSelect;
export type InsertPuskesmas = typeof puskesmas.$inferInsert;

/**
 * Diagnosing healthcare facilities. This is intentionally separate from
 * puskesmas because a case may be diagnosed by a hospital or private clinic.
 */
export const fasyankes = mysqlTable("fasyankes", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 100 }).notNull(),
  address: text("address"),
  phone: varchar("phone", { length: 20 }),
  regencyId: int("regencyId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Fasyankes = typeof fasyankes.$inferSelect;
export type InsertFasyankes = typeof fasyankes.$inferInsert;

/**
 * DBD case data table.
 * Stores individual case reports with location, severity, and temporal data.
 */
export const dbdCases = mysqlTable("dbd_cases", {
  id: int("id").autoincrement().primaryKey(),
  regencyId: int("regencyId").notNull(),
  provinceId: int("provinceId").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  casesCount: int("casesCount").notNull().default(1),
  deathsCount: int("deathsCount").notNull().default(0),
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).notNull(),
  clinicalStatus: mysqlEnum("clinicalStatus", clinicalStatuses).notNull().default("outpatient"),
  reportDate: date("reportDate").notNull(),
  puskesmasId: int("puskesmasId"),
  fasyankesId: int("fasyankesId"),
  age: int("age"),
  weight: decimal("weight", { precision: 5, scale: 2 }),
  // Encrypted application-layer storage for sensitive patient fields.
  patientNameEncrypted: text("patientNameEncrypted"),
  patientNameSearchHash: varchar("patientNameSearchHash", { length: 64 }),
  dateOfBirthEncrypted: text("dateOfBirthEncrypted"),
  genderEncrypted: text("genderEncrypted"),
  identityNumberEncrypted: text("identityNumberEncrypted"),
  addressEncrypted: text("addressEncrypted"),
  travelHistoryEncrypted: text("travelHistoryEncrypted"),
  description: text("description"),
  reportedBy: int("reportedBy").notNull(),
  isVerified: boolean("isVerified").default(false).notNull(),
  riskLevel: mysqlEnum("riskLevel", ["very_low", "low", "medium", "high", "critical"]).default("medium"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  patientNameSearchHashIdx: index("dbd_cases_patient_name_search_hash_idx").on(table.patientNameSearchHash),
}));

export type DBDCase = typeof dbdCases.$inferSelect;
export type InsertDBDCase = typeof dbdCases.$inferInsert;

/**
 * Case update history for audit trail.
 * Tracks all modifications to case data.
 */
export const caseHistory = mysqlTable("case_history", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull(),
  action: mysqlEnum("action", ["created", "updated", "deleted", "verified"]).notNull(),
  changedBy: int("changedBy").notNull(),
  previousData: text("previousData"),
  newData: text("newData"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CaseHistory = typeof caseHistory.$inferSelect;
export type InsertCaseHistory = typeof caseHistory.$inferInsert;

/**
 * Risk assessment table for K-Means clustering results.
 * Stores regency-level risk scores based on prediction algorithms.
 */
export const riskAssessments = mysqlTable("risk_assessments", {
  id: int("id").autoincrement().primaryKey(),
  regencyId: int("regencyId").notNull(),
  regencyName: varchar("regencyName", { length: 255 }).notNull(),
  riskCluster: int("riskCluster").notNull(), // 0-4 from K-Means
  riskLevel: mysqlEnum("riskLevel", ["very_low", "low", "medium", "high", "critical"]).notNull(),
  riskScore: decimal("riskScore", { precision: 5, scale: 2 }).notNull(), // 0-100
  casesCount: int("casesCount").notNull(),
  deathsCount: int("deathsCount").notNull(),
  affectedAreas: int("affectedAreas").notNull(),
  frequentItems: text("frequentItems"), // JSON string of Apriori frequent items
  predictedTrend: varchar("predictedTrend", { length: 50 }), // "increasing", "stable", "decreasing"
  lastUpdated: timestamp("lastUpdated").defaultNow().onUpdateNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RiskAssessment = typeof riskAssessments.$inferSelect;
export type InsertRiskAssessment = typeof riskAssessments.$inferInsert;
