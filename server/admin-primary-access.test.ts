import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { canBePrimaryAdmin } from "./db";

type TestUser = NonNullable<TrpcContext["user"]>;

function context(user: TestUser): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {}, ip: "127.0.0.1" } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

const primaryAdmin: TestUser = {
  id: 5430001,
  openId: "primary-admin-test",
  email: "primary-admin@example.test",
  name: "Primary Admin Test",
  loginMethod: "test",
  role: "admin",
  accountType: "dinkes_operator",
  organizationRole: "dinkes_admin",
  isPrimaryAdmin: true,
  isApproved: true,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const additionalAdmin: TestUser = { ...primaryAdmin, id: 5430002, openId: "additional-admin-test", isPrimaryAdmin: false };
const facilityAdmin: TestUser = { ...primaryAdmin, id: 5430003, openId: "facility-admin-test", role: "user", organizationRole: "facility_admin", accountType: "puskesmas", isPrimaryAdmin: false, facilityKind: "puskesmas", facilityId: 1 };
const facilityStaffWithAdminRole: TestUser = { ...primaryAdmin, id: 5430004, openId: "facility-staff-admin-role-test", role: "admin", organizationRole: "facility_staff", accountType: "puskesmas", isPrimaryAdmin: true, facilityKind: "puskesmas", facilityId: 1 };
const adminWithoutOrganization: TestUser = { ...primaryAdmin, id: 5430005, openId: "admin-without-organization-test", organizationRole: null, isPrimaryAdmin: false };

describe("Stage 4 primary Admin protection", () => {
  it("only considers an admin with dinkes_admin organization metadata eligible", () => {
    expect(canBePrimaryAdmin(primaryAdmin)).toBe(true);
    expect(canBePrimaryAdmin(facilityStaffWithAdminRole)).toBe(false);
    expect(canBePrimaryAdmin(facilityAdmin)).toBe(false);
  });

  it("allows the primary admin procedure to reach duplicate-email validation without creating an account", async () => {
    const caller = appRouter.createCaller(context(primaryAdmin));
    await expect(caller.admin.users.createDinkesAdmin({
      name: "Duplicate Validation",
      email: "admin.jepara@dinkes.go.id",
      password: "OnlyForValidation!2026",
    })).rejects.toThrow("Email sudah terdaftar");
  });

  it("rejects an additional Dinkes admin before account creation", async () => {
    const caller = appRouter.createCaller(context(additionalAdmin));
    await expect(caller.admin.users.createDinkesAdmin({
      name: "Should Not Be Created",
      email: "not-created@example.test",
      password: "OnlyForValidation!2026",
    })).rejects.toThrow("Hanya Admin Dinkes Utama");
  });

  it("rejects facility users from Admin Dinkes procedures", async () => {
    const caller = appRouter.createCaller(context(facilityAdmin));
    await expect(caller.admin.users.page({ limit: 10, offset: 0 })).rejects.toThrow("required permission");
  });

  it("rejects a facility_staff account even when its technical role is admin and flag is primary", async () => {
    const caller = appRouter.createCaller(context(facilityStaffWithAdminRole));
    await expect(caller.admin.users.page({ limit: 10, offset: 0 })).rejects.toThrow("required permission");
  });

  it("rejects a technical admin without Dinkes organization metadata", async () => {
    const caller = appRouter.createCaller(context(adminWithoutOrganization));
    await expect(caller.admin.users.page({ limit: 10, offset: 0 })).rejects.toThrow("required permission");
  });

  it("does not allow an additional admin to reset passwords", async () => {
    const caller = appRouter.createCaller(context(additionalAdmin));
    await expect(caller.auth.adminResetPassword({ userId: 5430001, newPassword: "OnlyForValidation!2026" })).rejects.toThrow("Hanya Admin Dinkes Utama");
  });
});
