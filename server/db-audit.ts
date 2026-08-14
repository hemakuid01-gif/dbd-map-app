import { caseHistory, dbdCases } from "../drizzle/schema";
import { getDb } from "./db";
import { eq } from "drizzle-orm";
import { redactPatientSnapshot } from "./patient-crypto";

export type AuditAction = "created" | "updated" | "deleted" | "verified";

/**
 * Log case creation to audit trail
 */
export async function logCaseCreated(
  caseId: number,
  changedBy: number,
  caseData: any
) {
  const db = await getDb();
  if (!db) return null;

  try {
    await db.insert(caseHistory).values({
      caseId,
      action: "created",
      changedBy,
      previousData: null,
      newData: JSON.stringify(redactPatientSnapshot(caseData)),
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("[Audit] Failed to log case creation:", error);
  }
}

/**
 * Log case update to audit trail
 */
export async function logCaseUpdated(
  caseId: number,
  changedBy: number,
  previousData: any,
  newData: any
) {
  const db = await getDb();
  if (!db) return null;

  try {
    await db.insert(caseHistory).values({
      caseId,
      action: "updated",
      changedBy,
      previousData: JSON.stringify(redactPatientSnapshot(previousData)),
      newData: JSON.stringify(redactPatientSnapshot(newData)),
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("[Audit] Failed to log case update:", error);
  }
}

/**
 * Log case deletion to audit trail
 */
export async function logCaseDeleted(
  caseId: number,
  changedBy: number,
  caseData: any
) {
  const db = await getDb();
  if (!db) return null;

  try {
    await db.insert(caseHistory).values({
      caseId,
      action: "deleted",
      changedBy,
      previousData: JSON.stringify(redactPatientSnapshot(caseData)),
      newData: null,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("[Audit] Failed to log case deletion:", error);
  }
}

/**
 * Log case verification status change
 */
export async function logCaseVerified(
  caseId: number,
  changedBy: number,
  isVerified: boolean,
  previousData: any
) {
  const db = await getDb();
  if (!db) return null;

  try {
    await db.insert(caseHistory).values({
      caseId,
      action: "verified",
      changedBy,
      previousData: JSON.stringify(redactPatientSnapshot(previousData)),
      newData: JSON.stringify(redactPatientSnapshot({ isVerified })),
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("[Audit] Failed to log case verification:", error);
  }
}

/**
 * Get case history/audit trail
 */
export async function getCaseHistory(caseId: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db
      .select()
      .from(caseHistory)
      .where(eq(caseHistory.caseId, caseId))
      .orderBy(caseHistory.createdAt);
  } catch (error) {
    console.error("[Audit] Failed to get case history:", error);
    return [];
  }
}

/**
 * Get recent audit logs (last N entries)
 */
export async function getRecentAuditLogs(limit = 50) {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db
      .select()
      .from(caseHistory)
      .orderBy(caseHistory.createdAt)
      .limit(limit);
  } catch (error) {
    console.error("[Audit] Failed to get recent audit logs:", error);
    return [];
  }
}
