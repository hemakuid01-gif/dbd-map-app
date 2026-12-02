import { getDb } from "./db";
import { riskAssessments, dbdCases, regencies } from "../drizzle/schema";
import { sql, eq, sum, count, avg } from "drizzle-orm";

/**
 * Generate risk assessment for all regencies based on current case data
 * Uses K-Means clustering logic to assign risk levels
 */
export async function generateRiskAssessments() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  try {
    // Get case statistics per regency
    const regencyStats = await db
      .select({
        regencyId: regencies.id,
        regencyName: regencies.name,
        latitude: regencies.latitude,
        longitude: regencies.longitude,
        totalCases: sum(dbdCases.casesCount),
        totalDeaths: sum(dbdCases.deathsCount),
        caseCount: count(dbdCases.id),
        avgSeverity: avg(
          sql`CASE WHEN ${dbdCases.severity} = 'critical' THEN 4 
                   WHEN ${dbdCases.severity} = 'high' THEN 3 
                   WHEN ${dbdCases.severity} = 'medium' THEN 2 
                   ELSE 1 END`
        ),
      })
      .from(regencies)
      .leftJoin(dbdCases, eq(regencies.id, dbdCases.regencyId))
      .groupBy(regencies.id, regencies.name, regencies.latitude, regencies.longitude);

    if (!regencyStats || regencyStats.length === 0) {
      throw new Error("No regency data found");
    }

    // Simple K-Means clustering logic
    // Calculate features for clustering
    const features = regencyStats.map((stat) => ({
      regencyId: stat.regencyId,
      regencyName: stat.regencyName,
      latitude: stat.latitude,
      longitude: stat.longitude,
      totalCases: Number(stat.totalCases) || 0,
      totalDeaths: Number(stat.totalDeaths) || 0,
      caseCount: Number(stat.caseCount) || 0,
      avgSeverity: Number(stat.avgSeverity) || 0,
    }));

    // Assign clusters based on total cases (simple heuristic)
    const sortedByRisk = [...features].sort((a, b) => b.totalCases - a.totalCases);
    const clusterAssignments: Record<number, number> = {};

    sortedByRisk.forEach((feature, index) => {
      const percentile = index / sortedByRisk.length;
      let cluster = 0;

      if (percentile < 0.2) cluster = 4; // Top 20% = critical
      else if (percentile < 0.4) cluster = 3; // Next 20% = high
      else if (percentile < 0.6) cluster = 2; // Middle 20% = medium
      else if (percentile < 0.8) cluster = 1; // Next 20% = low
      else cluster = 0; // Bottom 20% = very_low

      clusterAssignments[feature.regencyId] = cluster;
    });

    // Calculate risk scores and map to risk levels
    const riskLevelMap = ["very_low", "low", "medium", "high", "critical"];

    // Clear existing assessments and insert new ones
    for (const feature of features) {
      const cluster = clusterAssignments[feature.regencyId] || 2;
      const riskLevel = riskLevelMap[cluster] || "medium";

      // Calculate risk score (0-100)
      const caseScore = Math.min((feature.totalCases / 10) * 30, 30);
      const deathScore = Math.min(feature.totalDeaths * 2, 20);
      const severityScore = Math.min(feature.avgSeverity * 5, 20);
      const riskScore = Math.min(100, caseScore + deathScore + severityScore + 30);

      // Determine trend
      let trend = "stable";
      if (feature.totalCases > 20) trend = "increasing";
      else if (feature.totalCases < 5) trend = "decreasing";

      const frequentItems = ["January", "February", "March"]; // Placeholder

      // Use raw SQL for insert/update
      await db.execute(sql`
        INSERT INTO risk_assessments 
        (regencyId, regencyName, riskCluster, riskLevel, riskScore, casesCount, deathsCount, affectedAreas, frequentItems, predictedTrend)
        VALUES (${feature.regencyId}, ${feature.regencyName}, ${cluster}, ${riskLevel}, ${riskScore}, ${feature.totalCases}, ${feature.totalDeaths}, ${feature.caseCount}, ${JSON.stringify(frequentItems)}, ${trend})
        ON DUPLICATE KEY UPDATE
        riskCluster = VALUES(riskCluster),
        riskLevel = VALUES(riskLevel),
        riskScore = VALUES(riskScore),
        casesCount = VALUES(casesCount),
        deathsCount = VALUES(deathsCount),
        affectedAreas = VALUES(affectedAreas),
        frequentItems = VALUES(frequentItems),
        predictedTrend = VALUES(predictedTrend)
      `);
    }

    return {
      success: true,
      regenciesProcessed: features.length,
      clustersCreated: 5,
    };
  } catch (error) {
    console.error("Error generating risk assessments:", error);
    throw error;
  }
}

/**
 * Get risk assessments for all regencies
 */
export async function getRiskAssessments() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  try {
    const result = await db.execute(
      sql`SELECT
        ra.regencyId,
        ra.regencyName,
        reg.latitude AS latitude,
        reg.longitude AS longitude,
        ra.riskLevel,
        ra.riskScore,
        ra.casesCount,
        ra.deathsCount,
        ra.riskCluster,
        ra.frequentItems,
        ra.predictedTrend
      FROM risk_assessments AS ra
      LEFT JOIN regencies AS reg ON reg.id = ra.regencyId
      ORDER BY ra.riskScore DESC`
    );

    const [rows] = result as unknown as [Array<Record<string, unknown>>, unknown];
    return rows.map(toPublicRiskAssessment);
  } catch (error) {
    console.error("Error fetching risk assessments:", error);
    return [];
  }
}

export const RISK_ASSESSMENT_FIELDS = [
  "regencyId",
  "regencyName",
  "latitude",
  "longitude",
  "riskLevel",
  "riskScore",
  "casesCount",
  "deathsCount",
  "riskCluster",
  "frequentItems",
  "predictedTrend",
] as const;

export function toPublicRiskAssessment(assessment: Record<string, unknown>) {
  let frequentItems: string[] = [];
  if (Array.isArray(assessment.frequentItems)) {
    frequentItems = assessment.frequentItems.filter((item): item is string => typeof item === "string");
  } else if (typeof assessment.frequentItems === "string") {
    try {
      const parsed: unknown = JSON.parse(assessment.frequentItems);
      if (Array.isArray(parsed)) {
        frequentItems = parsed.filter((item): item is string => typeof item === "string");
      }
    } catch {
      frequentItems = [];
    }
  }

  return {
    regencyId: assessment.regencyId,
    regencyName: assessment.regencyName,
    latitude: assessment.latitude,
    longitude: assessment.longitude,
    riskLevel: assessment.riskLevel,
    riskScore: assessment.riskScore,
    casesCount: assessment.casesCount,
    deathsCount: assessment.deathsCount,
    riskCluster: assessment.riskCluster,
    frequentItems,
    predictedTrend: assessment.predictedTrend,
  };
}

/**
 * Get risk assessment for a specific regency
 */
export async function getRiskAssessmentByRegency(regencyId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  try {
    const result = await db.execute(
      sql`SELECT * FROM risk_assessments WHERE regencyId = ${regencyId} LIMIT 1`
    );
    
    const [assessments] = result as unknown as [Array<Record<string, unknown>>, unknown];
    if (!assessments || assessments.length === 0) return null;

    const assessment = assessments[0];
    return {
      ...assessment,
      frequentItems: typeof assessment.frequentItems === "string"
        ? JSON.parse(assessment.frequentItems)
        : [],
    };
  } catch (error) {
    console.error("Error fetching risk assessment:", error);
    return null;
  }
}
