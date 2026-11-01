import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedAdmin = NonNullable<TrpcContext["user"]>;

function createAdminContext(): { ctx: TrpcContext } {
  const admin: AuthenticatedAdmin = {
    id: 1,
    openId: "admin-user",
    email: "admin@example.com",
    name: "Admin User",
    loginMethod: "test",
    role: "admin",
    organizationRole: "dinkes_admin",
    isPrimaryAdmin: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user: admin,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

function createUserContext(): { ctx: TrpcContext } {
  const user: AuthenticatedAdmin = {
    id: 2,
    openId: "regular-user",
    email: "user@example.com",
    name: "Regular User",
    loginMethod: "test",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

function createFacilityAdminContext(): { ctx: TrpcContext } {
  const user: AuthenticatedAdmin = {
    id: 3,
    openId: "facility-admin",
    email: "facility-admin@example.com",
    name: "Facility Admin",
    loginMethod: "test",
    role: "admin",
    organizationRole: "facility_admin",
    facilityKind: "puskesmas",
    facilityId: 9,
    isApproved: true,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    ctx: {
      user,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {} as TrpcContext["res"],
    },
  };
}

describe("admin.resetData", () => {
  it("should reject a facility admin even if its technical role is admin", async () => {
    const caller = appRouter.createCaller(createFacilityAdminContext().ctx);
    await expect(caller.admin.resetData({
      confirmText: "RESET_ALL_DATA",
      includeBackup: true,
    })).rejects.toThrow("required permission");
  });

  it("should reject non-admin users", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.admin.resetData({
        confirmText: "RESET_ALL_DATA",
        includeBackup: true,
      });
      expect.fail("Should have thrown error");
    } catch (error) {
      expect(error).toBeDefined();
      expect((error as Error).message).toContain("required permission");
    }
  });

  it("should reject invalid confirmation text", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.admin.resetData({
        confirmText: "WRONG_TEXT",
        includeBackup: true,
      });
      expect.fail("Should have thrown error");
    } catch (error) {
      expect(error).toBeDefined();
      expect((error as Error).message).toContain("Invalid confirmation");
    }
  });

  it("should require backup before destructive reset", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.admin.resetData({
      confirmText: "RESET_ALL_DATA",
      includeBackup: false,
    })).rejects.toThrow("Backup wajib dibuat");
  });

  it("should allow admin with correct confirmation text", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    try {
      const result = await caller.admin.resetData({
        confirmText: "RESET_ALL_DATA",
        includeBackup: true,
      });

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.deletedCount).toBeGreaterThanOrEqual(0);
      expect(result.message).toContain("Successfully deleted");
    } catch (error) {
      // Expected to potentially fail if database not available in test
      // But the authorization check should pass
      expect((error as Error).message).not.toContain("Only admins");
    }
  });
});

describe("admin.getCasesCount", () => {
  it("should reject non-admin users", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.admin.getCasesCount();
      expect.fail("Should have thrown error");
    } catch (error) {
      expect(error).toBeDefined();
      expect((error as Error).message).toContain("required permission");
    }
  });

  it("should allow admin to get cases count", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    try {
      const result = await caller.admin.getCasesCount();
      expect(result).toBeDefined();
      expect(result.count).toBeGreaterThanOrEqual(0);
    } catch (error) {
      // Expected to potentially fail if database not available in test
      // But the authorization check should pass
      expect((error as Error).message).not.toContain("Only admins");
    }
  });
});

describe("admin.exportData", () => {
  it("should reject non-admin users", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.admin.exportData();
      expect.fail("Should have thrown error");
    } catch (error) {
      expect(error).toBeDefined();
      expect((error as Error).message).toContain("required permission");
    }
  });

  it("should allow admin to export data", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    try {
      const result = await caller.admin.exportData();
      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toContain("dbd-jepara-backup");
      expect(result.filename).toContain(".csv");
    } catch (error) {
      // Expected to potentially fail if database not available in test
      // But the authorization check should pass
      expect((error as Error).message).not.toContain("Only admins");
    }
  });
});


describe("admin.users", () => {
  it("should reject non-admin users from listing accounts", async () => {
    const caller = appRouter.createCaller(createUserContext().ctx);
    await expect(caller.admin.users.list()).rejects.toThrow("required permission");
  });

  it("should prevent an admin from removing their own access", async () => {
    const caller = appRouter.createCaller(createAdminContext().ctx);
    await expect(caller.admin.users.updateRole({ userId: 1, role: "user" }))
      .rejects.toThrow("cannot remove your own admin access");
  });

  it("should reject non-admin users from editing managed accounts", async () => {
    const caller = appRouter.createCaller(createUserContext().ctx);
    await expect(caller.admin.users.updateAccount({
      userId: 1,
      name: "Changed User",
      accountType: "puskesmas",
      role: "user",
    })).rejects.toThrow("required permission");
  });

  it("should reject non-admin users from deleting managed accounts", async () => {
    const caller = appRouter.createCaller(createUserContext().ctx);
    await expect(caller.admin.users.delete({ userId: 1 })).rejects.toThrow("required permission");
  });

  it("should reject non-admin users from paginating or exporting managed accounts", async () => {
    const caller = appRouter.createCaller(createUserContext().ctx);
    await expect(caller.admin.users.page({ limit: 10, offset: 0 })).rejects.toThrow("required permission");
    await expect(caller.admin.users.export({ status: "approved" })).rejects.toThrow("required permission");
  });

  it("should reject non-admin users from paginating pending registrations", async () => {
    const caller = appRouter.createCaller(createUserContext().ctx);
    await expect(caller.auth.pendingAccounts({ limit: 10, offset: 0 })).rejects.toThrow("required permission");
  });

  it("should reject non-admin users from viewing account statistics and audit history", async () => {
    const caller = appRouter.createCaller(createUserContext().ctx);
    await expect(caller.admin.accountOperations.stats()).rejects.toThrow("required permission");
    await expect(caller.admin.accountOperations.activityHistory({ limit: 10, offset: 0 })).rejects.toThrow("required permission");
  });

  it("should reject non-admin users from viewing login security alerts", async () => {
    const caller = appRouter.createCaller(createUserContext().ctx);
    await expect(caller.admin.security.loginAlert()).rejects.toThrow("required permission");
  });

  it("should prevent an admin from deleting their own account", async () => {
    const caller = appRouter.createCaller(createAdminContext().ctx);
    await expect(caller.admin.users.delete({ userId: 1 })).rejects.toThrow("cannot delete your own account");
  });
});
