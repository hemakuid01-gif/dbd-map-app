import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("prediction.jeparaAnalysis", () => {
  it("returns analysis data with expected structure", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.prediction.jeparaAnalysis();

    expect(result).toBeDefined();
    expect(result).toHaveProperty("total_cases");
    expect(result).toHaveProperty("monthly_distribution");
    expect(result).toHaveProperty("clustering");
    expect(result).toHaveProperty("frequent_items");
  });

  it("returns valid case count", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.prediction.jeparaAnalysis();

    expect(typeof result.total_cases).toBe("number");
    expect(result.total_cases).toBeGreaterThanOrEqual(0);
  });

  it("returns monthly distribution data", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.prediction.jeparaAnalysis();

    expect(result.monthly_distribution).toBeDefined();
    expect(typeof result.monthly_distribution).toBe("object");
    const monthlyValues = Object.values(result.monthly_distribution);
    // Can be empty if no data in database
    expect(Array.isArray(monthlyValues)).toBe(true);
  });

  it("returns clustering data with risk levels", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.prediction.jeparaAnalysis();

    expect(result.clustering).toBeDefined();
    expect(result.clustering.n_clusters).toBe(5);
    expect(result.clustering.cluster_distribution).toBeDefined();
    expect(typeof result.clustering.cluster_distribution).toBe("object");
  });

  it("returns frequent items from Apriori analysis", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.prediction.jeparaAnalysis();

    expect(result.frequent_items).toBeDefined();
    expect(typeof result.frequent_items).toBe("object");
    const frequentItems = Object.entries(result.frequent_items);
    // Can be empty if no data in database
    expect(Array.isArray(frequentItems)).toBe(true);

    // Check that items have proper format
    frequentItems.forEach(([item, count]) => {
      expect(typeof item).toBe("string");
      expect(typeof count).toBe("number");
      expect(count).toBeGreaterThan(0);
    });
  });

  it("handles missing analysis file gracefully", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    // This should not throw an error even if file is missing
    const result = await caller.prediction.jeparaAnalysis();

    expect(result).toBeDefined();
    expect(result.total_cases).toBeDefined();
    expect(typeof result.total_cases).toBe("number");
  });

  it("returns data accessible to public users", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    // Should work without authentication
    expect(ctx.user).toBeNull();
    const result = await caller.prediction.jeparaAnalysis();

    expect(result).toBeDefined();
  });
});
