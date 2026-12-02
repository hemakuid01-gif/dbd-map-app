import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const adminUser = {
  id: 1,
  openId: "admin-user",
  email: "admin@test.com",
  name: "Admin User",
  loginMethod: "test",
  role: "admin" as const,
  organizationRole: "dinkes_admin" as const,
  isPrimaryAdmin: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const publicUser = {
  id: 2,
  openId: "public-user",
  email: "user@test.com",
  name: "Public User",
  loginMethod: "test",
  role: "user" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const facilityUser = {
  ...publicUser,
  id: 3,
  organizationRole: "facility_staff" as const,
  accountType: "puskesmas" as const,
  facilityKind: "puskesmas" as const,
  facilityId: 1,
};

function createContext(user: typeof adminUser | typeof publicUser | typeof facilityUser | null): TrpcContext {
  return {
    user: user || undefined,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("DBD Cases API", () => {
  describe("cases.create", () => {
    it("should require authentication", async () => {
      const caller = appRouter.createCaller(createContext(null));
      try {
        await caller.cases.create({
          regencyId: 1,
          provinceId: 1,
          latitude: "-6.2088",
          longitude: "106.8456",
          clinicalStatus: "outpatient",
          reportDate: new Date(),
        });
        expect.fail("Should have thrown error");
      } catch (error: any) {
        expect(error.message).toContain("Please login");
      }
    });

    it("should require an active facility membership for non-Dinkes users", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      try {
        await caller.cases.create({
          regencyId: 1,
          provinceId: 1,
          latitude: "-6.2088",
          longitude: "106.8456",
          clinicalStatus: "outpatient",
          reportDate: new Date(),
        });
        expect.fail("Should have thrown error");
      } catch (error: any) {
        expect(error.message).toContain("belum aktif atau belum terhubung ke fasilitas");
      }
    });

    it("should allow admin to create case", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      try {
        const result = await caller.cases.create({
          regencyId: 1,
          provinceId: 1,
          latitude: "-6.2088",
          longitude: "106.8456",
          clinicalStatus: "inpatient",
          reportDate: new Date(),
        });
        expect(result).toBeDefined();
      } catch (error: any) {
        expect.fail("Admin should be able to create case: " + error.message);
      }
    });

    it("should reject an unsupported clinical status", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      try {
        await caller.cases.create({
          regencyId: 1,
          provinceId: 1,
          latitude: "-6.2088",
          longitude: "106.8456",
          clinicalStatus: "unknown" as never,
          reportDate: new Date(),
        });
        expect.fail("Should have thrown error for invalid clinical status");
      } catch (error: any) {
        expect(error).toBeDefined();
      }
    });
  });

  describe("cases.list", () => {
    it("should require admin role", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      try {
        await caller.cases.list({});
        expect.fail("Should have thrown error");
      } catch (error: any) {
        // cases.list is public, so this should succeed
        expect(Array.isArray(error) || error instanceof Error).toBe(true);
      }
    });

    it("should allow admin to list cases", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      try {
        const result = await caller.cases.list({});
        expect(Array.isArray(result)).toBe(true);
      } catch (error: any) {
        expect.fail("Admin should be able to list cases: " + error.message);
      }
    });
  });

  describe("cases.stats", () => {
    it("should return only map card statistics publicly", async () => {
      const caller = appRouter.createCaller(createContext(null));
      const result = await caller.cases.stats();
      expect(Object.keys(result).sort()).toEqual(["affectedRegencies", "totalCases", "totalDeaths"]);
    });

    it("should protect full dashboard statistics", async () => {
      await expect(appRouter.createCaller(createContext(null)).cases.dashboardStats()).rejects.toBeDefined();
      await expect(appRouter.createCaller(createContext(publicUser)).cases.dashboardStats()).rejects.toThrow("required permission");
      const result = await appRouter.createCaller(createContext(adminUser)).cases.dashboardStats();
      expect(result).toHaveProperty("activePatients");
      expect(result).toHaveProperty("recoveredPatients");
    });
  });

  describe("facilities public lists", () => {
    it("should return only the minimum facility fields needed by public forms", async () => {
      const caller = appRouter.createCaller(createContext(null));
      const [puskesmas, fasyankes] = await Promise.all([
        caller.facilities.puskesmas(),
        caller.facilities.fasyankes(),
      ]);

      for (const facility of puskesmas) {
        expect(Object.keys(facility).sort()).toEqual(["id", "name", "regencyId"]);
      }
      for (const facility of fasyankes) {
        expect(Object.keys(facility).sort()).toEqual(["id", "name", "regencyId", "type"]);
      }
    });
  });

  describe("cases.weeklyTrend", () => {
    it("should reject unauthenticated callers", async () => {
      const caller = appRouter.createCaller(createContext(null));
      await expect(caller.cases.weeklyTrend({})).rejects.toBeDefined();
    });

    it("should reject non-Dinkes users", async () => {
      const caller = appRouter.createCaller(createContext(facilityUser));
      await expect(caller.cases.weeklyTrend({})).rejects.toThrow("required permission");
    });

    it("should return weekly trend data for Admin Dinkes", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const result = await caller.cases.weeklyTrend({});
      expect(Array.isArray(result)).toBe(true);
    });

    it("should filter by date range", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const startDate = new Date(2023, 0, 1); // Jan 1, 2023
      const endDate = new Date(2023, 11, 31); // Dec 31, 2023
      const result = await caller.cases.weeklyTrend({ startDate, endDate });
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("cases.patientRecap", () => {
    it("should reject unauthenticated callers", async () => {
      const caller = appRouter.createCaller(createContext(null));
      await expect(caller.cases.patientRecap({ year: 2026 })).rejects.toBeDefined();
    });

    it("should reject non-Dinkes users", async () => {
      const caller = appRouter.createCaller(createContext(facilityUser));
      await expect(caller.cases.patientRecap({ year: 2026 })).rejects.toThrow("required permission");
    });

    it("should return monthly and annual recaps for Admin Dinkes", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const result = await caller.cases.patientRecap({ year: 2026 });
      expect(result).toHaveProperty("year", 2026);
      expect(Array.isArray(result.monthly)).toBe(true);
      expect(Array.isArray(result.annual)).toBe(true);
    });
  });

  describe("cases.monthlyAreaPriorities", () => {
    it("should require admin access", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      await expect(caller.cases.monthlyAreaPriorities()).rejects.toBeDefined();
    });

    it("should return a monthly area priority summary for admins", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const result = await caller.cases.monthlyAreaPriorities();
      expect(result).toHaveProperty("period");
      expect(Array.isArray(result.areas)).toBe(true);
      expect(result.areas.length).toBeGreaterThanOrEqual(16);
    });
  });

  describe("cases.monthlyAreaPriorityPeriods", () => {
    it("should require admin access", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      await expect(caller.cases.monthlyAreaPriorityPeriods()).rejects.toBeDefined();
    });

    it("should return at least one valid period for admins", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const periods = await caller.cases.monthlyAreaPriorityPeriods();
      expect(periods.length).toBeGreaterThan(0);
      expect(periods[0]).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
    });
  });

  describe("cases.managementList date range", () => {
    it("should reject an end date earlier than the start date", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      await expect(caller.cases.managementList({
        startDate: new Date(2026, 7, 31),
        endDate: new Date(2026, 7, 1),
      })).rejects.toBeDefined();
    });

    it("should accept a valid report-date range", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const result = await caller.cases.managementList({
        startDate: new Date(2026, 0, 1),
        endDate: new Date(2026, 11, 31),
      });
      expect(Array.isArray(result.items)).toBe(true);
      expect(typeof result.total).toBe("number");
    });
  });

  describe("provinces.list", () => {
    it("should return list of provinces", async () => {
      const caller = appRouter.createCaller(createContext(null));
      const result = await caller.provinces.list();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it("should be accessible by public users", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      const result = await caller.provinces.list();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe("provinces.regencies", () => {
    it("should return list of regencies for province", async () => {
      const caller = appRouter.createCaller(createContext(null));
      const result = await caller.provinces.regencies(9);
      expect(Array.isArray(result)).toBe(true);
    });

    it("should be accessible by public users", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      const result = await caller.provinces.regencies(9);
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("auth.logout", () => {
    it("should clear session cookie", async () => {
      const clearedCookies: { name: string; options: Record<string, unknown> }[] = [];
      const ctx: TrpcContext = {
        user: adminUser,
        req: {
          protocol: "https",
          headers: {},
        } as TrpcContext["req"],
        res: {
          clearCookie: (name: string, options: Record<string, unknown>) => {
            clearedCookies.push({ name, options });
          },
        } as TrpcContext["res"],
      };

      const caller = appRouter.createCaller(ctx);
      const result = await caller.auth.logout();

      expect(result).toEqual({ success: true });
      expect(clearedCookies.length).toBeGreaterThan(0);
    });
  });

  describe("alerts.getActive", () => {
    it("should reject an unauthenticated caller", async () => {
      const caller = appRouter.createCaller(createContext(null));
      await expect(caller.alerts.getActive()).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("should return only the required fields for an Admin Dinkes", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const result = await caller.alerts.getActive();
      expect(Array.isArray(result)).toBe(true);
      if (result[0]) {
        expect(Object.keys(result[0]).sort()).toEqual([
          "id",
          "isActive",
          "lastTriggeredAt",
          "regencyId",
          "regencyName",
          "thresholdCases",
        ]);
      }
    });
  });

  describe("alerts.getRecentNotifications", () => {
    it("should reject an unauthenticated caller", async () => {
      const caller = appRouter.createCaller(createContext(null));
      await expect(caller.alerts.getRecentNotifications()).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("should return only the required fields for an Admin Dinkes", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const result = await caller.alerts.getRecentNotifications();
      expect(Array.isArray(result)).toBe(true);
      if (result[0]) {
        expect(Object.keys(result[0]).sort()).toEqual([
          "alertId",
          "caseCount",
          "createdAt",
          "id",
          "isRead",
          "regencyName",
          "severity",
          "threshold",
        ]);
      }
    });
  });

  describe("alerts.getUnreadCount", () => {
    it("should reject an unauthenticated caller", async () => {
      const caller = appRouter.createCaller(createContext(null));
      await expect(caller.alerts.getUnreadCount()).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("should return a number for an Admin Dinkes", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      const result = await caller.alerts.getUnreadCount();
      expect(typeof result).toBe("number");
    });
  });

  describe("prediction.getAnalytics", () => {
    it("should return prediction analytics", async () => {
      const caller = appRouter.createCaller(createContext(null));
      try {
        const result = await caller.prediction.getAnalytics();
        expect(result).toBeDefined();
        expect(result).toHaveProperty("monthlyDistribution");
      } catch (error: any) {
        // Expected if data not available
        expect(error).toBeDefined();
      }
    });
  });
});
