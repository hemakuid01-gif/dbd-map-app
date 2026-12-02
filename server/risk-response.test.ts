import { describe, expect, it } from "vitest";
import { RISK_ASSESSMENT_FIELDS, toPublicRiskAssessment } from "./db-risk";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const adminUser = { id: 1, openId: "risk-admin", email: "risk-admin@example.test", name: "Risk Admin", loginMethod: "test", role: "admin" as const, organizationRole: "dinkes_admin" as const, isPrimaryAdmin: false, isApproved: true, isActive: true, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() };
const facilityUser = { ...adminUser, id: 2, role: "user" as const, organizationRole: "facility_staff" as const };

function context(user: typeof adminUser | typeof facilityUser | null): TrpcContext {
  return { user, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
}

describe("risk.assessments access", () => {
  it("rejects unauthenticated and non-Dinkes callers", async () => {
    await expect(appRouter.createCaller(context(null)).risk.assessments()).rejects.toBeDefined();
    await expect(appRouter.createCaller(context(facilityUser)).risk.assessments()).rejects.toThrow("required permission");
  });

  it("allows Admin Dinkes to read assessments", async () => {
    expect(Array.isArray(await appRouter.createCaller(context(adminUser)).risk.assessments())).toBe(true);
  });
});

describe("risk.assessments response", () => {
  it("returns only frontend fields and parses frequentItems", () => {
    const result = toPublicRiskAssessment({
      id: 42,
      regencyId: 1,
      regencyName: "Jepara",
      latitude: "-6.589",
      longitude: "110.668",
      riskLevel: "high",
      riskScore: "82.50",
      casesCount: 12,
      deathsCount: 1,
      riskCluster: 3,
      affectedAreas: 4,
      frequentItems: '["January", "March"]',
      predictedTrend: "increasing",
      lastUpdated: new Date(),
      createdAt: new Date(),
    });

    expect(Object.keys(result).sort()).toEqual([...RISK_ASSESSMENT_FIELDS].sort());
    expect(result.frequentItems).toEqual(["January", "March"]);
    expect(result).not.toHaveProperty("id");
    expect(result).not.toHaveProperty("affectedAreas");
    expect(result).not.toHaveProperty("lastUpdated");
  });
});
