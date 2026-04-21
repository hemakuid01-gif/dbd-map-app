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
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extended with role field for admin/public distinction.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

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
  reportDate: date("reportDate").notNull(),
  description: text("description"),
  reportedBy: int("reportedBy").notNull(),
  isVerified: boolean("isVerified").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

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
