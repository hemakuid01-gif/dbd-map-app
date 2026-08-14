import { getDb, getDBDCases } from "./db";
import { dbdCases } from "../drizzle/schema";
import { sql } from "drizzle-orm";

function csvEscape(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Export all DBD cases as CSV string for backup before reset.
 * This is admin-only at the router boundary; patient values are decrypted
 * only in memory and are never written back to the database by this helper.
 */
export async function exportCasesAsCSV(): Promise<string> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    const cases = await getDBDCases({ limit: 1_000_000 });
    const headers = [
      "ID",
      "Patient Name",
      "Date of Birth",
      "Gender",
      "Identity Number",
      "Address",
      "Travel History",
      "Province ID",
      "Regency ID",
      "Puskesmas ID",
      "Fasyankes ID",
      "Cases Count",
      "Deaths Count",
      "Severity",
      "Age",
      "Weight (kg)",
      "Verified",
      "Latitude",
      "Longitude",
      "Description",
      "Report Date",
      "Reported By",
      "Created At",
      "Updated At",
    ];

    const rows = cases.map((c) => [
      c.id,
      c.patientName,
      c.dateOfBirth,
      c.gender,
      c.identityNumber,
      c.address,
      c.travelHistory,
      c.provinceId,
      c.regencyId,
      c.puskesmasId,
      c.fasyankesId,
      c.casesCount,
      c.deathsCount,
      c.severity,
      c.age,
      c.weight,
      c.isVerified,
      c.latitude,
      c.longitude,
      c.description,
      c.reportDate,
      c.reportedBy,
      c.createdAt,
      c.updatedAt,
    ]);

    return [
      headers.map(csvEscape).join(","),
      ...rows.map((row) => row.map(csvEscape).join(",")),
    ].join("\n");
  } catch (error) {
    console.error("Error exporting cases as CSV:", error);
    throw error;
  }
}

/**
 * Delete all DBD cases from database.
 * This is a destructive operation and is protected by adminProcedure plus
 * explicit confirmation in the router.
 */
export async function deleteAllCases(): Promise<{ deletedCount: number }> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    const result = await db.execute(sql`DELETE FROM ${dbdCases}`);
    const mutationResult = result as unknown as { affectedRows?: number };
    const deletedCount = mutationResult.affectedRows ?? 0;
    console.log(`[Database] Deleted ${deletedCount} DBD cases`);
    return { deletedCount };
  } catch (error) {
    console.error("Error deleting all cases:", error);
    throw error;
  }
}

export async function getCasesCount(): Promise<number> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    const result = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(dbdCases);
    return result[0]?.count || 0;
  } catch (error) {
    console.error("Error getting cases count:", error);
    throw error;
  }
}
