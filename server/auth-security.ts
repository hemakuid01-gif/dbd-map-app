import { createHmac } from "node:crypto";
import { getDb } from "./db";
import { authAudit, loginRateLimits, users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth-crypto";

// Fallback only for local tooling that intentionally runs without a database.
// Production deployments use the shared MySQL table below.
const fallbackLoginAttempts = new Map<string, { count: number; windowStartedAt: number; lockedUntil: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_TIME_MS = 15 * 60 * 1000; // 15 minutes
const WINDOW_TIME_MS = 15 * 60 * 1000;

function getRateLimitSecret() {
  return process.env.RATE_LIMIT_SECRET || process.env.JWT_SECRET || "local-rate-limit-secret";
}

function hashRateLimitKey(scope: "account" | "ip", value: string) {
  return createHmac("sha256", getRateLimitSecret())
    .update(`${scope}:${value.trim().toLowerCase()}`)
    .digest("hex");
}

export function getRateLimitKeys(email: string, ipAddress: string) {
  return [
    hashRateLimitKey("account", email),
    hashRateLimitKey("ip", ipAddress || "unknown"),
  ];
}

async function getDatabaseRateLimit(keyHash: string) {
  const db = await getDb();
  if (!db) return null;

  const now = new Date();
  const rows = await db.select({
    failedCount: loginRateLimits.failedCount,
    windowStartedAt: loginRateLimits.windowStartedAt,
    lockedUntil: loginRateLimits.lockedUntil,
  }).from(loginRateLimits).where(eq(loginRateLimits.keyHash, keyHash)).limit(1);
  const record = rows[0];
  if (!record) return { allowed: true };

  if (record.lockedUntil && record.lockedUntil > now) {
    return { allowed: false, retryAfterSeconds: Math.ceil((record.lockedUntil.getTime() - now.getTime()) / 1000) };
  }

  const windowExpired = now.getTime() - record.windowStartedAt.getTime() >= WINDOW_TIME_MS;
  if (windowExpired) {
    await db.update(loginRateLimits).set({ failedCount: 0, lockedUntil: null, windowStartedAt: now }).where(eq(loginRateLimits.keyHash, keyHash));
    return { allowed: true };
  }

  if (record.failedCount >= MAX_ATTEMPTS) {
    const lockedUntil = new Date(now.getTime() + LOCKOUT_TIME_MS);
    await db.update(loginRateLimits).set({ lockedUntil }).where(eq(loginRateLimits.keyHash, keyHash));
    return { allowed: false, retryAfterSeconds: Math.ceil(LOCKOUT_TIME_MS / 1000) };
  }

  return { allowed: true };
}

function getFallbackRateLimit(keyHash: string) {
  const now = Date.now();
  const record = fallbackLoginAttempts.get(keyHash);
  if (!record) return { allowed: true };
  if (record.lockedUntil > now) {
    return { allowed: false, retryAfterSeconds: Math.ceil((record.lockedUntil - now) / 1000) };
  }
  if (now - record.windowStartedAt >= WINDOW_TIME_MS) {
    fallbackLoginAttempts.delete(keyHash);
    return { allowed: true };
  }
  if (record.count >= MAX_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_TIME_MS;
    return { allowed: false, retryAfterSeconds: Math.ceil(LOCKOUT_TIME_MS / 1000) };
  }
  return { allowed: true };
}

export async function checkRateLimit(email: string, ipAddress = "unknown"): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const keys = getRateLimitKeys(email, ipAddress);
  const databaseResults = await Promise.all(keys.map((key) => getDatabaseRateLimit(key)));
  if (databaseResults.every((result) => result !== null)) {
    return databaseResults.find((result) => result && !result.allowed) ?? { allowed: true };
  }

  return keys.map(getFallbackRateLimit).find((result) => !result.allowed) ?? { allowed: true };
}

export async function recordLoginAttempt(email: string, ipAddress = "unknown", success: boolean) {
  const keys = getRateLimitKeys(email, ipAddress);
  const db = await getDb();
  if (db) {
    const now = new Date();
    await db.transaction(async (tx) => {
      for (const keyHash of keys) {
        if (success) {
          await tx.delete(loginRateLimits).where(eq(loginRateLimits.keyHash, keyHash));
          continue;
        }

        const rows = await tx.select().from(loginRateLimits).where(eq(loginRateLimits.keyHash, keyHash)).limit(1);
        const record = rows[0];
        const windowExpired = !record || now.getTime() - record.windowStartedAt.getTime() >= WINDOW_TIME_MS;
        const failedCount = windowExpired ? 1 : record.failedCount + 1;
        const lockedUntil = failedCount >= MAX_ATTEMPTS ? new Date(now.getTime() + LOCKOUT_TIME_MS) : null;

        if (!record) {
          await tx.insert(loginRateLimits).values({ keyHash, failedCount, windowStartedAt: now, lockedUntil });
        } else {
          await tx.update(loginRateLimits).set({ failedCount, windowStartedAt: windowExpired ? now : record.windowStartedAt, lockedUntil }).where(eq(loginRateLimits.keyHash, keyHash));
        }
      }
    });
    return;
  }

  const now = Date.now();
  for (const keyHash of keys) {
    if (success) {
      fallbackLoginAttempts.delete(keyHash);
      continue;
    }
    const current = fallbackLoginAttempts.get(keyHash);
    const record = !current || now - current.windowStartedAt >= WINDOW_TIME_MS
      ? { count: 1, windowStartedAt: now, lockedUntil: 0 }
      : { ...current, count: current.count + 1 };
    if (record.count >= MAX_ATTEMPTS) record.lockedUntil = now + LOCKOUT_TIME_MS;
    fallbackLoginAttempts.set(keyHash, record);
  }
}

export async function logAuthAudit(email: string, action: string, ipAddress?: string, details?: string) {
  try {
    const db = await getDb();
    if (!db) return;
    await db.insert(authAudit).values({
      email,
      action,
      ipAddress: ipAddress || null,
      details: details || null,
    });
  } catch (error) {
    console.error("Failed to write auth audit log:", error);
  }
}

export async function resetUserPasswordByAdmin(userId: number, newPasswordPlain: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  try {
    const newHash = await hashPassword(newPasswordPlain);
    await db.update(users).set({ passwordHash: newHash }).where(eq(users.id, userId));
    return true;
  } catch (error) {
    console.error("Failed to reset password:", error);
    return false;
  }
}
