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
export async function getAllProvinces() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(provinces).orderBy(provinces.name);
}

/**
 * Get all regencies for a specific province
 */
export async function getRegenciesByProvince(provinceId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(regencies).where(eq(regencies.provinceId, provinceId)).orderBy(regencies.name);
}

/**
 * Get all DBD cases with optional filters
 */
export async function getDBDCases(filters?: {
  provinceId?: number;
  regencyId?: number;
  startDate?: Date;
  endDate?: Date;
  severity?: string;
}) {
  const db = await getDb();
  if (!db) return [];

  let conditions = [];

  if (filters?.provinceId) {
    conditions.push(eq(dbdCases.provinceId, filters.provinceId));
  }
  if (filters?.regencyId) {
    conditions.push(eq(dbdCases.regencyId, filters.regencyId));
  }
  if (filters?.severity) {
    conditions.push(eq(dbdCases.severity, filters.severity as any));
  }

  const query = db.select().from(dbdCases);
  if (conditions.length === 0) {
    return query.orderBy(dbdCases.reportDate);
  }

  return query.where(conditions.length === 1 ? conditions[0] : sql`${conditions.join(' AND ')}`).orderBy(dbdCases.reportDate);
}

/**
 * Get case statistics
 */
export async function getCaseStatistics() {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select({
    totalCases: sql`SUM(${dbdCases.casesCount})`,
    totalDeaths: sql`SUM(${dbdCases.deathsCount})`,
    affectedRegencies: sql`COUNT(DISTINCT ${dbdCases.regencyId})`,
    affectedProvinces: sql`COUNT(DISTINCT ${dbdCases.provinceId})`,
  }).from(dbdCases);

  return result[0] || null;
}

/**
 * Get weekly trend data
 */
export async function getWeeklyTrend(weeks: number = 12) {
  const db = await getDb();
  if (!db) return [];

  try {
    // Use raw SQL to avoid MySQL strict mode GROUP BY issues
    const weekFormat = sql`DATE_FORMAT(${dbdCases.reportDate}, '%Y-%W')`;
    const result = await db.select({
      week: weekFormat,
      totalCases: sql<number>`SUM(${dbdCases.casesCount})`,
      totalDeaths: sql<number>`SUM(${dbdCases.deathsCount})`,
    }).from(dbdCases)
      .groupBy(weekFormat)
      .orderBy(sql`${weekFormat} DESC`)
      .limit(weeks) as any;

    return result || [];
  } catch (error) {
    console.error("Error fetching weekly trend:", error);
    return [];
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

  return db.update(dbdCases).set(updates).where(eq(dbdCases.id, id));
}

/**
 * Delete a DBD case
 */
export async function deleteDBDCase(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.delete(dbdCases).where(eq(dbdCases.id, id));
}

/**
 * Get single DBD case by ID
 */
export async function getDBDCaseById(id: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(dbdCases).where(eq(dbdCases.id, id)).limit(1);
  return result[0] || null;
}

// TODO: add feature queries here as your schema grows.
