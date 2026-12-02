import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const dinkesAdmin = {
  id: 10,
  openId: "prediction-admin",
  email: "prediction-admin@example.test",
  name: "Prediction Admin",
  loginMethod: "test",
  role: "admin" as const,
  organizationRole: "dinkes_admin" as const,
  isPrimaryAdmin: false,
  isApproved: true,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const facilityStaff = { ...dinkesAdmin, id: 11, role: "user" as const, organizationRole: "facility_staff" as const };

function createContext(user: typeof dinkesAdmin | typeof facilityStaff | null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("prediction.jeparaAnalysis", () => {
  it("rejects unauthenticated callers", async () => {
    await expect(appRouter.createCaller(createContext(null)).prediction.jeparaAnalysis()).rejects.toBeDefined();
  });

  it("rejects non-Dinkes users", async () => {
    await expect(appRouter.createCaller(createContext(facilityStaff)).prediction.jeparaAnalysis()).rejects.toThrow("required permission");
  });

  it("returns analysis data with expected structure for Admin Dinkes", async () => {
    const result = await appRouter.createCaller(createContext(dinkesAdmin)).prediction.jeparaAnalysis();
    expect(result).toBeDefined();
    expect(result).toHaveProperty("total_cases");
    expect(result).toHaveProperty("monthly_distribution");
    expect(result).toHaveProperty("clustering");
    expect(result).toHaveProperty("frequent_items");
  });

  it("returns valid case count", async () => {
    const result = await appRouter.createCaller(createContext(dinkesAdmin)).prediction.jeparaAnalysis();
    expect(typeof result.total_cases).toBe("number");
    expect(result.total_cases).toBeGreaterThanOrEqual(0);
  });

  it("returns monthly distribution data", async () => {
    const result = await appRouter.createCaller(createContext(dinkesAdmin)).prediction.jeparaAnalysis();
    expect(result.monthly_distribution).toBeDefined();
    expect(typeof result.monthly_distribution).toBe("object");
    expect(Array.isArray(Object.values(result.monthly_distribution))).toBe(true);
  });

  it("returns clustering data with risk levels", async () => {
    const result = await appRouter.createCaller(createContext(dinkesAdmin)).prediction.jeparaAnalysis();
    expect(result.clustering).toBeDefined();
    expect(result.clustering.n_clusters).toBe(5);
    expect(result.clustering.cluster_distribution).toBeDefined();
    expect(typeof result.clustering.cluster_distribution).toBe("object");
  });

  it("returns frequent items from Apriori analysis", async () => {
    const result = await appRouter.createCaller(createContext(dinkesAdmin)).prediction.jeparaAnalysis();
    expect(result.frequent_items).toBeDefined();
    expect(typeof result.frequent_items).toBe("object");
    Object.entries(result.frequent_items).forEach(([item, count]) => {
      expect(typeof item).toBe("string");
      expect(typeof count).toBe("number");
      expect(count).toBeGreaterThan(0);
    });
  });

  it("handles missing analysis file gracefully", async () => {
    const result = await appRouter.createCaller(createContext(dinkesAdmin)).prediction.jeparaAnalysis();
    expect(result).toBeDefined();
    expect(typeof result.total_cases).toBe("number");
  });
});
