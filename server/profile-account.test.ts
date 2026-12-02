import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { users } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { getDb, getUserByOpenId, upsertUser } from "./db";
import { appRouter } from "./routers";
import { describeRealDatabaseTestSkip } from "./test-database-guard";

const skipReason = describeRealDatabaseTestSkip();
if (skipReason) console.warn(`[profile-account.test] ${skipReason}`);

describe("auth.updateProfile", () => {
  it.skipIf(Boolean(skipReason))("allows an authenticated facility staff account to update its own display name", async () => {
    const nonce = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const openId = `profile_test_${nonce}`;
    await upsertUser({
      openId,
      name: "Nama Lama",
      email: `profile-${nonce}@contoh.test`,
      loginMethod: "local",
      role: "user",
      accountType: "puskesmas",
      organizationRole: "facility_staff",
      facilityKind: "puskesmas",
      facilityId: 1,
      isApproved: true,
      isActive: true,
    });

    try {
      const user = await getUserByOpenId(openId);
      if (!user) throw new Error("Akun test tidak dapat dibuat");
      const ctx: TrpcContext = {
        user,
        req: { protocol: "https", headers: {}, ip: "127.0.0.1" } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };
      const result = await appRouter.createCaller(ctx).auth.updateProfile({ name: "Nama Baru Petugas" });
      expect(result).toEqual({ name: "Nama Baru Petugas" });
      expect((await getUserByOpenId(openId))?.name).toBe("Nama Baru Petugas");
    } finally {
      const db = await getDb();
      if (db) await db.delete(users).where(eq(users.openId, openId));
    }
  });
});
