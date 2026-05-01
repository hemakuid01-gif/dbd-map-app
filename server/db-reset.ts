import { getDb } from "./db";
import { dbdCases } from "../drizzle/schema";
import { sql } from "drizzle-orm";

/**
 * Export all DBD cases as CSV string for backup before reset
 */
export async function exportCasesAsCSV(): Promise<string> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    const cases = await db.select().from(dbdCases);

    // CSV Header
    const headers = [
      "ID",
      "Patient Name",
      "Province ID",
      "Regency ID",
      "Cases Count",
      "Deaths Count",
      "Severity",
      "Latitude",
      "Longitude",
      "Description",
      "Report Date",
      "Reported By",
      "Created At",
      "Updated At",
    ];

    // CSV Rows
    const rows = cases.map((c) => [
      c.id,
      c.patientName || "",
      c.provinceId,
      c.regencyId,
      c.casesCount,
      c.deathsCount,
      c.severity,
      c.latitude || "",
      c.longitude || "",
      c.description ? `"${c.description.replace(/"/g, '""')}"` : "",
      c.reportDate.toISOString().split("T")[0],
      c.reportedBy,
      c.createdAt.toISOString(),
      c.updatedAt.toISOString(),
    ]);

    // Combine headers and rows
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    return csv;
  } catch (error) {
    console.error("Error exporting cases as CSV:", error);
    throw error;
  }
}

/**
 * Delete all DBD cases from database
 * This is a destructive operation - should only be called with proper confirmation
 */
export async function deleteAllCases(): Promise<{ deletedCount: number }> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    // Get count before deletion
    const result = await db.execute(
      sql`DELETE FROM ${dbdCases}`
    );

    // Return number of deleted rows
    const deletedCount = (result as any).affectedRows || 0;

    console.log(`[Database] Deleted ${deletedCount} DBD cases`);

    return { deletedCount };
  } catch (error) {
    console.error("Error deleting all cases:", error);
    throw error;
  }
}

/**
 * Get count of DBD cases before reset
 */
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
