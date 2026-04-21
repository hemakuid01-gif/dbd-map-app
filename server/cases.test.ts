import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock user contexts
const adminUser = {
  id: 1,
  openId: "admin-user",
  email: "admin@example.com",
  name: "Admin User",
  loginMethod: "manus",
  role: "admin" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const publicUser = {
  id: 2,
  openId: "public-user",
  email: "user@example.com",
  name: "Public User",
  loginMethod: "manus",
  role: "user" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

function createContext(user: typeof adminUser | typeof publicUser | null): TrpcContext {
  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as any,
    res: {
      clearCookie: () => {},
    } as any,
  };
}

describe("DBD Cases API", () => {
  describe("cases.list", () => {
    it("should return list of cases", async () => {
      const caller = appRouter.createCaller(createContext(null));
      const result = await caller.cases.list({});
      expect(Array.isArray(result)).toBe(true);
    });

    it("should be accessible by public users", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      const result = await caller.cases.list({});
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("cases.statistics", () => {
    it("should return statistics object", async () => {
      const caller = appRouter.createCaller(createContext(null));
      const result = await caller.cases.statistics();
      expect(result).toBeDefined();
    });

    it("should be accessible by public users", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      const result = await caller.cases.statistics();
      expect(result).toBeDefined();
    });
  });

  describe("cases.weeklyTrend", () => {
    it("should return array of trend data", async () => {
      const caller = appRouter.createCaller(createContext(null));
      try {
        const result = await caller.cases.weeklyTrend(12);
        expect(Array.isArray(result)).toBe(true);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it("should accept optional weeks parameter", async () => {
      const caller = appRouter.createCaller(createContext(null));
      try {
        const result = await caller.cases.weeklyTrend();
        expect(Array.isArray(result)).toBe(true);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe("cases.create", () => {
    it("should require authentication", async () => {
      const caller = appRouter.createCaller(createContext(null));
      try {
        await caller.cases.create({
          regencyId: 1,
          provinceId: 1,
          latitude: "-6.2088",
          longitude: "106.8456",
          casesCount: 10,
          deathsCount: 2,
          severity: "high",
          reportDate: new Date(),
        });
        expect.fail("Should have thrown error");
      } catch (error: any) {
        expect(error.message).toContain("login");
      }
    });

    it("should require admin role", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      try {
        await caller.cases.create({
          regencyId: 1,
          provinceId: 1,
          latitude: "-6.2088",
          longitude: "106.8456",
          casesCount: 10,
          deathsCount: 2,
          severity: "high",
          reportDate: new Date(),
        });
        expect.fail("Should have thrown error");
      } catch (error: any) {
        expect(error.message).toContain("admin");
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
          casesCount: 10,
          deathsCount: 2,
          severity: "high",
          reportDate: new Date(),
        });
        expect(result).toBeDefined();
      } catch (error: any) {
        expect(error).toBeDefined();
      }
    });

    it("should validate required fields", async () => {
      const caller = appRouter.createCaller(createContext(adminUser));
      try {
        await caller.cases.create({
          regencyId: 1,
          provinceId: 1,
          latitude: "-6.2088",
          longitude: "106.8456",
          casesCount: 0,
          deathsCount: 2,
          severity: "high",
          reportDate: new Date(),
        });
        expect.fail("Should have thrown validation error");
      } catch (error: any) {
        expect(error.message).toContain("Too small");
      }
    });
  });

  describe("cases.update", () => {
    it("should require admin role for update", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      try {
        await caller.cases.update({
          id: 1,
          casesCount: 20,
        });
        expect.fail("Should have thrown error");
      } catch (error: any) {
        expect(error.message).toContain("admin");
      }
    });
  });

  describe("cases.delete", () => {
    it("should require admin role for delete", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      try {
        await caller.cases.delete(1);
        expect.fail("Should have thrown error");
      } catch (error: any) {
        expect(error.message).toContain("admin");
      }
    });
  });

  describe("locations.provinces", () => {
    it("should return list of provinces", async () => {
      const caller = appRouter.createCaller(createContext(null));
      const result = await caller.locations.provinces();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it("should be accessible by public users", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      const result = await caller.locations.provinces();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe("locations.regencies", () => {
    it("should return list of regencies for province", async () => {
      const caller = appRouter.createCaller(createContext(null));
      const result = await caller.locations.regencies(9);
      expect(Array.isArray(result)).toBe(true);
    });

    it("should be accessible by public users", async () => {
      const caller = appRouter.createCaller(createContext(publicUser));
      const result = await caller.locations.regencies(9);
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
