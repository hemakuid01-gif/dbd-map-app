import { getDb } from "./db";
import { authAudit, users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth-crypto";

// In-memory rate limiter for login attempts (IP / email based)
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_TIME_MS = 15 * 60 * 1000; // 15 minutes

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (!record) return { allowed: true };

  if (record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  if (record.count >= MAX_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_TIME_MS;
    loginAttempts.set(key, record);
    return { allowed: false, retryAfterSeconds: Math.ceil(LOCKOUT_TIME_MS / 1000) };
  }

  return { allowed: true };
}

export function recordLoginAttempt(key: string, success: boolean) {
  const now = Date.now();
  const record = loginAttempts.get(key) || { count: 0, lockedUntil: 0 };
  if (success) {
    loginAttempts.delete(key);
  } else {
    record.count += 1;
    if (record.count >= MAX_ATTEMPTS) {
      record.lockedUntil = now + LOCKOUT_TIME_MS;
    }
    loginAttempts.set(key, record);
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
