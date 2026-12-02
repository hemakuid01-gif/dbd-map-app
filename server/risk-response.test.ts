import { describe, expect, it } from "vitest";
import { RISK_ASSESSMENT_FIELDS, toPublicRiskAssessment } from "./db-risk";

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
