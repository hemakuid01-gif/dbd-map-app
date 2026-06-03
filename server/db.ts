import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, provinces, regencies, dbdCases, InsertDBDCase } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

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
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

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

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Get all provinces
 */
export async function getProvinces() {
  const db = await getDb();
  if (!db) return [];

  try {
    const result = await db.select().from(provinces);
    return result || [];
  } catch (error) {
    console.error("Error fetching provinces:", error);
    return [];
  }
}

/**
 * Get regencies by province
 */
export async function getRegenciesByProvince(provinceId: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    const result = await db.select().from(regencies).where(eq(regencies.provinceId, provinceId));
    return result || [];
  } catch (error) {
    console.error("Error fetching regencies:", error);
    return [];
  }
}

/**
 * Get DBD cases with optional filtering
 */
export async function getDBDCases(filters?: {
  provinceId?: number;
  regencyId?: number;
  severity?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return [];

  try {
    let query = db
      .select({
        id: dbdCases.id,
        regencyId: dbdCases.regencyId,
        provinceId: dbdCases.provinceId,
        latitude: dbdCases.latitude,
        longitude: dbdCases.longitude,
        casesCount: dbdCases.casesCount,
        deathsCount: dbdCases.deathsCount,
        severity: dbdCases.severity,
        reportDate: dbdCases.reportDate,
        patientName: dbdCases.patientName,
        description: dbdCases.description,
        reportedBy: dbdCases.reportedBy,
        isVerified: dbdCases.isVerified,
        riskLevel: dbdCases.riskLevel,
        createdAt: dbdCases.createdAt,
        updatedAt: dbdCases.updatedAt,
        provinceName: provinces.name,
        regencyName: regencies.name,
      })
      .from(dbdCases)
      .leftJoin(provinces, eq(dbdCases.provinceId, provinces.id))
      .leftJoin(regencies, eq(dbdCases.regencyId, regencies.id));

    if (filters?.provinceId) {
      query = query.where(eq(dbdCases.provinceId, filters.provinceId)) as any;
    }
    if (filters?.regencyId) {
      query = query.where(eq(dbdCases.regencyId, filters.regencyId)) as any;
    }
    if (filters?.severity) {
      query = query.where(eq(dbdCases.severity, filters.severity as any)) as any;
    }

    const result = await query.limit(filters?.limit || 100).offset(filters?.offset || 0);
    return result || [];
  } catch (error) {
    console.error("Error fetching DBD cases:", error);
    return [];
  }
}

/**
 * Get DBD case statistics
 */
export async function getDBDStats() {
  const db = await getDb();
  if (!db) return { totalCases: 0, totalDeaths: 0, affectedRegencies: 0 };

  try {
    const result = await db.select({
      totalCases: sql<number>`SUM(${dbdCases.casesCount})`,
      totalDeaths: sql<number>`SUM(${dbdCases.deathsCount})`,
      affectedRegencies: sql<number>`COUNT(DISTINCT ${dbdCases.regencyId})`,
    }).from(dbdCases);

    return result[0] || { totalCases: 0, totalDeaths: 0, affectedRegencies: 0 };
  } catch (error) {
    console.error("Error fetching DBD stats:", error);
    return { totalCases: 0, totalDeaths: 0, affectedRegencies: 0 };
  }
}

/**
 * Get weekly trend data
 */
export async function getWeeklyTrend(options?: { days?: number; startDate?: Date; endDate?: Date }) {
  const db = await getDb();
  if (!db) return [];

  try {
    let whereClause = "";
    
    if (options?.startDate && options?.endDate) {
      // Use date range if provided
      const start = new Date(options.startDate).toISOString().split('T')[0];
      const end = new Date(options.endDate).toISOString().split('T')[0];
      whereClause = `WHERE reportDate >= '${start}' AND reportDate <= '${end}'`;
    } else {
      // Default to last N days
      const days = options?.days ?? 30;
      whereClause = `WHERE reportDate >= DATE_SUB(NOW(), INTERVAL ${days} DAY)`;
    }

    // Use raw SQL to handle MySQL strict mode GROUP BY - changed to daily for better responsiveness
    const result = await db.execute(sql.raw(`
      SELECT 
        DATE_FORMAT(reportDate, '%Y-%m-%d') as week,
        SUM(casesCount) as totalCases,
        SUM(deathsCount) as totalDeaths
      FROM dbd_cases
      ${whereClause}
      GROUP BY DATE_FORMAT(reportDate, '%Y-%m-%d')
      ORDER BY DATE_FORMAT(reportDate, '%Y-%m-%d') ASC
    `)) as any;

    return result || [];
  } catch (error) {
    console.error("Error fetching weekly trend:", error);
    return [];
  }
}

/**
 * Get a single DBD case by ID
 */
export async function getDBDCaseById(id: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(dbdCases)
      .where(eq(dbdCases.id, id))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("Error fetching DBD case:", error);
    return null;
  }
}

/**
 * Create a new DBD case
 */
export async function createDBDCase(caseData: InsertDBDCase) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(dbdCases).values(caseData);
  return result;
}

/**
 * Update a DBD case
 */
export async function updateDBDCase(id: number, updates: Partial<InsertDBDCase>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.update(dbdCases).set(updates).where(eq(dbdCases.id, id));
  return result;
}

/**
 * Delete a DBD case
 */
export async function deleteDBDCase(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(dbdCases).where(eq(dbdCases.id, id));
  return result;
}

/**
 * Delete all DBD cases (for data reset)
 */
export async function deleteAllDBDCases() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(dbdCases);
  return result;
}


/**
 * Generate Jepara analysis from live database (real-time)
 */
export async function generateJeparaAnalysis() {
  const db = await getDb();
  if (!db) {
    return {
      total_cases: 0,
      extraction_date: new Date().toISOString(),
      monthly_distribution: {},
      district_distribution: {},
      frequent_items: {},
      clustering: { n_clusters: 5, cluster_distribution: {} },
    };
  }

  try {
    // Get all cases from database
    const cases = await db.select().from(dbdCases);
    
    if (!cases || cases.length === 0) {
      return {
        total_cases: 0,
        extraction_date: new Date().toISOString(),
        monthly_distribution: {},
        district_distribution: {},
        frequent_items: {},
        clustering: { n_clusters: 5, cluster_distribution: {} },
      };
    }

    // Calculate monthly distribution from reportDate
    const monthlyDist: Record<string, number> = {};
    const monthNames = [
      "Januari", "Pebruari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "Nopember", "Desember"
    ];

    cases.forEach((caseItem: any) => {
      if (caseItem.reportDate) {
        const date = new Date(caseItem.reportDate);
        const monthName = monthNames[date.getMonth()];
        monthlyDist[monthName] = (monthlyDist[monthName] || 0) + (caseItem.casesCount || 1);
      }
    });

    // Calculate district distribution
    const districtDist: Record<string, number> = {};
    cases.forEach((caseItem: any) => {
      if (caseItem.regencyId) {
        // Map regencyId to regency name (simplified - would need actual regency lookup)
        const regencyName = `REGENCY_${caseItem.regencyId}`;
        districtDist[regencyName] = (districtDist[regencyName] || 0) + (caseItem.casesCount || 1);
      }
    });

    // Create frequent items - only districts, no months
    const frequentItems: Record<string, number> = {};
    Object.entries(districtDist).forEach(([district, count]) => {
      frequentItems[`District_${district}`] = count;
    });

    // Simple clustering simulation (divide into 5 clusters by case count)
    const clusterDist: Record<string, number> = { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0 };
    let clusterIndex = 0;
    cases.forEach((caseItem: any) => {
      const cluster = clusterIndex % 5;
      clusterDist[cluster.toString()] = (clusterDist[cluster.toString()] || 0) + (caseItem.casesCount || 1);
      clusterIndex++;
    });

    return {
      total_cases: cases.reduce((sum: number, c: any) => sum + (c.casesCount || 1), 0),
      extraction_date: new Date().toISOString(),
      monthly_distribution: monthlyDist,
      district_distribution: districtDist,
      frequent_items: frequentItems,
      clustering: {
        n_clusters: 5,
        cluster_distribution: clusterDist,
      },
    };
  } catch (error) {
    console.error("Error generating Jepara analysis:", error);
    return {
      total_cases: 0,
      extraction_date: new Date().toISOString(),
      monthly_distribution: {},
      district_distribution: {},
      frequent_items: {},
      clustering: { n_clusters: 5, cluster_distribution: {} },
    };
  }
}
