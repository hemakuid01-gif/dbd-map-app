import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb, upsertUser } from "./db";
import { hashPassword } from "./auth-crypto";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { describeRealDatabaseTestSkip } from "./test-database-guard";

const skipReason = describeRealDatabaseTestSkip();
if (skipReason) console.warn(`[admin-login-recovery.test] ${skipReason}`);

describe("auth.localLogin admin recovery", () => {
  it.skipIf(Boolean(skipReason))("authenticates an approved Admin Dinkes account using email or username", async () => {
    const cookieCalls: Array<{ name: string; value: string }> = [];
    const nonce = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const email = `admin-recovery-${nonce}@dinkes.test`;
    const openId = `local_${email.replace(/[^a-z0-9]/g, "_")}`;
    const password = "AdminRecoveryTest!2026";
    const username = `admin-recovery-${nonce}`;
    await upsertUser({
      openId,
      name: "Admin Dinkes Test",
      email,
      username,
      passwordHash: await hashPassword(password),
      loginMethod: "local",
      role: "admin",
      accountType: "dinkes_operator",
      organizationRole: "dinkes_admin",
      isApproved: true,
      isActive: true,
      isPrimaryAdmin: true,
    });
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {}, ip: "127.0.0.1" } as TrpcContext["req"],
      res: {
        cookie: (name: string, value: string) => cookieCalls.push({ name, value }),
      } as TrpcContext["res"],
    };

    try {
      const caller = appRouter.createCaller(ctx);
      const result = await caller.auth.localLogin({ email: username, password });
      expect(result.role).toBe("admin");
      expect(result.organizationRole).toBe("dinkes_admin");
      expect(result).not.toHaveProperty("isApproved");
      expect(result.isPrimaryAdmin).toBe(true);
      expect(cookieCalls).toHaveLength(1);
      const emailResult = await caller.auth.localLogin({ email, password });
      expect(emailResult.id).toBe(result.id);
      expect(cookieCalls).toHaveLength(2);
      const me = await appRouter.createCaller({ ...ctx, user: result }).auth.me();
      expect(me).not.toHaveProperty("passwordHash");
    } finally {
      const db = await getDb();
      if (db) await db.delete(users).where(eq(users.openId, openId));
    }
  }, 15_000);
});
